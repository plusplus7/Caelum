"""Single-use Darwin writer. No server, legacy state, destination arguments or logging."""
import base64
import contextlib
import ctypes
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import pwd
import re
import secrets
import stat
import subprocess
import sys

FINAL = 'Caelum.html'
DIR = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
NEW = os.O_RDWR | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
NATIVE = Path(__file__).resolve().with_name('location')
LIB = ctypes.CDLL(None, use_errno=True)


def require(condition):
    if not condition:
        raise ValueError('private export refused')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(data):
    return json.dumps(data, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def decode_record(raw):
    # The decoder resolves escapes before calling this hook for every object,
    # including objects nested in arrays. Never echo a private key or value.
    def unique_members(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError('duplicate JSON member')
            result[key] = value
        return result

    return json.loads(raw, object_pairs_hook=unique_members)


def identity(s):
    return [s.st_dev, s.st_ino, s.st_birthtime]


def native(mode, *fds):
    subprocess.run([NATIVE, mode, *map(str, fds)], pass_fds=fds,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)


def private(fd, directory=False):
    s = os.fstat(fd)
    require(s.st_uid == os.getuid() and stat.S_IMODE(s.st_mode) == (0o700 if directory else 0o600))
    require(stat.S_ISDIR(s.st_mode) if directory else stat.S_ISREG(s.st_mode) and s.st_nlink == 1)
    native('acl', fd)
    return identity(s)


def chain(path):
    require(path.is_absolute() and '..' not in path.parts)
    with contextlib.ExitStack() as stack:
        fd = os.open('/', DIR)
        stack.callback(os.close, fd)
        ids = []
        ancestry = []
        for name in path.parts[1:]:
            require(name not in ('CloudStorage', 'Mobile Documents', 'dist', 'public', '.git'))
            fd = os.open(name, DIR, dir_fd=fd)
            stack.callback(os.close, fd)
            s = os.fstat(fd)
            # Root-owned sticky scratch parents are safe for unique test roots.
            require(s.st_uid in (0, os.getuid()) and
                    (not s.st_mode & 0o022 or (s.st_uid == 0 and s.st_mode & stat.S_ISVTX)))
            try:
                os.stat('.git', dir_fd=fd, follow_symlinks=False)
            except FileNotFoundError:
                pass
            else:
                raise ValueError('repository')
            ancestry.append(fd)
            ids.append(identity(s))
        native('acl', *ancestry)
        private(fd, True)
        return os.dup(fd), ids


def read_fd(fd):
    os.lseek(fd, 0, 0)
    with os.fdopen(os.dup(fd), 'rb') as stream:
        return stream.read()


def read_at(directory, name):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
    try:
        private(fd)
        return read_fd(fd)
    finally:
        os.close(fd)


def flush(fd, data):
    with os.fdopen(os.dup(fd), 'ab') as stream:
        stream.write(data)
        stream.flush()
        os.fsync(fd)


def implementation():
    files = [Path('package.json'), Path('package-lock.json'), Path('LICENSE'), Path('NOTICES.md')]
    for directory in ('bin', 'atlas', 'reference'):
        files.extend(p for p in Path(directory).iterdir() if p.is_file())
    return digest(encode({str(p): digest(p.read_bytes()) for p in files}))


def check_history(history, csv, decisions, mapping):
    old, eligible = history['d12'], history['eligibility']
    require(old['source'] == digest(csv) and old['decisions'] == digest(decisions))
    require(old['mapping'] == (digest(mapping) if mapping is not None else None))
    require(all(re.fullmatch('[0-9a-f]{64}', key) for key in [old['receipt'], eligible['generation']]))
    require(eligible['rules'] == 'v2-inclusive-utc' and type(eligible['attest']) is bool)
    cutoff = datetime.date.fromisoformat(eligible['cutoff'])
    require(cutoff.isoformat() == eligible['cutoff'] and cutoff <= datetime.datetime.now(datetime.timezone.utc).date())
    return encode(dict(csv=base64.b64encode(csv).decode(), plan=decode_record(decisions),
                       mapping=decode_record(mapping) if mapping is not None else None,
                       pairs=old['pairs'], cutoff=eligible['cutoff'], attest=eligible['attest']))


class Export:
    def __init__(self, root, inputs):
        self.stack = contextlib.ExitStack()
        self.root_path, self.inputs = root, inputs
        self.pins = {}
        self.root, _ = self.pin(root)
        self.review, _ = self.pin(root/'Review')
        self.ledger = os.open('ledger', os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=self.review)
        self.stack.callback(os.close, self.ledger)
        self.ledger_id = private(self.ledger)
        self.check_paths()

    def close(self):
        self.stack.close()

    def pin(self, path):
        fd, current = chain(path)
        if path in self.pins:
            os.close(fd)
            held, expected = self.pins[path]
            require(current == expected and private(held, True) == expected[-1])
        else:
            self.stack.callback(os.close, fd)
            require(all(ids[-1] != current[-1] for _, ids in self.pins.values()))
            self.pins[path] = fd, current
        return self.pins[path]

    def check_destination(self, expected):
        self.out, self.destination = self.pin(self.root_path/'PrivateExports')
        require(self.destination[:-1] == self.pins[self.root_path][1])
        if expected is not None:
            require(encode(self.destination) == encode(expected))
        native('location', self.out)

    def check_paths(self):
        # Revocation must still work after the source or output disappears.
        self.pin(self.root_path)
        self.pin(self.root_path/'Review')
        native('location', self.root, self.review)
        require(identity(os.stat('ledger', dir_fd=self.review, follow_symlinks=False)) ==
                private(self.ledger) == self.ledger_id)

    @contextlib.contextmanager
    def locked(self):
        fcntl.flock(self.ledger, fcntl.LOCK_EX)
        try:
            self.check_paths()
            rows = read_fd(self.ledger).splitlines()
            self.events = []
            previous = ''
            for line in rows:
                record = decode_record(line)
                require(record['previous'] == previous and record['hash'] == digest(encode([previous, record['event']])))
                previous = record['hash']
                self.events.append(record['event'])
            self.previous = previous
            yield
        finally:
            fcntl.flock(self.ledger, fcntl.LOCK_UN)

    def record(self, state, **fields):
        event = dict(state=state, **fields)
        entry = dict(previous=self.previous, event=event, hash=digest(encode([self.previous, event])))
        flush(self.ledger, encode(entry)+b'\n')
        self.previous = entry['hash']
        self.events.append(event)

    def evidence(self):
        self.check_destination(None)
        self.source, source_ids = self.pin(self.inputs)
        require(len(self.pins) == 4)
        raw = read_at(self.review, 'history.json')
        history = decode_record(raw)
        old, era = history['d12'], history['eligibility']
        # Two independently attested historical records, outside the input workspace.
        receipt = read_at(self.review, 'decision-receipt.json')
        generation = read_at(self.review, 'eligibility.json')
        require(old['receipt'] == digest(receipt) and era['generation'] == digest(generation))
        require(encode(decode_record(receipt)) == encode(dict(reference='#262 D12', source=old['source'],
                decisions=old['decisions'], mapping=old['mapping'], pairs=old['pairs'])))
        record = decode_record(generation)
        require(type(record) is dict and type(record.get('attest')) is bool)
        require(all(type(record.get(k)) is str for k in ('reference','receipt','rules','cutoff')))
        require(encode(record) == encode(dict(reference='#274', receipt=old['receipt'],
                rules=era['rules'], cutoff=era['cutoff'], attest=era['attest'])))
        mapping = read_at(self.source, 'import.mapping.json') if history['d12']['mapping'] is not None else None
        payload = check_history(history, read_at(self.source, 'input.csv'), read_at(self.source, 'review.json'), mapping)
        return dict(history=digest(raw), implementation=implementation(), owner=os.getuid(),
                    purpose='one-private-numbered-html', destination=self.destination, name=FINAL,
                    ledger=self.ledger_id, sourceRoot=source_ids), payload

    def prepare(self):
        with self.locked():
            require(not self.events)
            request, _ = self.evidence()
            request['nonce'] = secrets.token_hex(32)
            raw = encode(request)
            fd = os.open('request.json', NEW, 0o600, dir_fd=self.review)
            try:
                private(fd)
                flush(fd, raw)
                os.fsync(self.review)
            finally:
                os.close(fd)
            self.record('requested', request=digest(raw))

    def approved(self):
        raw = read_at(self.review, 'request.json')
        require(self.events[0] == dict(state='requested', request=digest(raw)))
        request, payload = self.evidence()
        request['nonce'] = decode_record(raw)['nonce']
        require(raw == encode(request))
        approval = read_at(self.review, 'approval.json')
        require(encode(decode_record(approval)) == encode(dict(request, allow=True, permanent=True, localOnly=True)))
        return payload, digest(approval)

    def revoke(self):
        with self.locked():
            state = self.events[-1]['state']
            if state in ('published', 'intent'):
                return 'published' if state == 'published' else 'uncertain'
            if state != 'revoked':
                self.record('revoked')
            return 'revoked'

    def matching(self, name, fd, expected):
        require(private(fd) == expected == identity(os.stat(name, dir_fd=self.out, follow_symlinks=False)))

    def recover(self):
        with self.locked():
            state = self.events[-1]['state']
            if state in ('published', 'abandoned'):
                return state
            stage = next((e for e in self.events if e['state']=='staging'), None)
            if not stage:
                return 'no-stage'
            try:
                require(stage['destination'])
                self.check_destination(stage['destination'])
            except Exception:
                return 'uncertain'
            name = stage['name']
            require(re.fullmatch(r'\.pending-[0-9a-f]{32}', name))
            try:
                fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=self.out)
            except FileNotFoundError:
                if state != 'intent':
                    return 'no-stage'
                try:
                    fd = os.open(FINAL, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=self.out)
                    try:
                        self.matching(FINAL, fd, stage['identity'])
                        require(digest(read_fd(fd)) == self.events[-1]['digest'])
                        os.fsync(self.out)
                        self.check_destination(stage['destination'])
                        self.matching(FINAL, fd, stage['identity'])
                        self.record('published')
                        return 'published'
                    finally:
                        os.close(fd)
                except Exception:
                    return 'uncertain'
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                self.check_destination(stage['destination'])
                self.matching(name, fd, stage['identity'])
                os.unlink(name, dir_fd=self.out)
                os.fsync(self.out)
                self.record('abandoned')
                return 'abandoned'
            finally:
                os.close(fd)

    def barrier(self, step):
        # Overridden by synthetic fault-injection tests only.
        pass

    def publish(self):
        with self.locked():
            require(len(self.events)==1 and self.events[0]['state']=='requested')
            # A durable second witness also denies replay after a torn ledger tail.
            spent = os.open('spent', NEW, 0o600, dir_fd=self.review)
            try:
                private(spent)
                flush(spent, self.events[0]['request'].encode())
                os.fsync(self.review)
            finally:
                os.close(spent)
            self.record('consumed')
            payload, approval = self.approved()
        result = subprocess.run(['node','--input-type=module','-e',
            "import {assemble} from './bin/offline.js'; await assemble()"], input=payload,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True).stdout
        require(result.startswith(b'<!doctype html>') and result.endswith(b'</html>'))
        name = '.pending-'+secrets.token_hex(16)
        with self.locked():
            require(self.events[-1]['state']=='consumed')
            require(self.approved()==(payload, approval))
            fd = os.open(name, NEW, 0o600, dir_fd=self.out)
            self.stack.callback(os.close, fd)
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            expected = private(fd)
            self.record('staging', name=name, identity=expected, destination=self.destination)
            os.fsync(self.out)
        try:
            flush(fd, result)
            require(read_fd(fd)==result)
            self.barrier('staged')
            with self.locked():
                require(self.events[-1]['state']=='staging' and self.approved()==(payload, approval))
                self.record('intent', digest=digest(result))
                self.barrier('before')
                self.check_paths()
                require(self.approved()==(payload, approval))
                require(read_fd(fd)==result)
                self.check_destination(self.destination)
                self.matching(name, fd, expected)
                if LIB.renameatx_np(self.out, name.encode(), self.out, FINAL.encode(), 4):
                    raise OSError(ctypes.get_errno())
                self.barrier('after')
                os.fsync(self.out)
                self.check_paths()
                self.check_destination(self.destination)
                self.matching(FINAL, fd, expected)
                require(read_fd(fd)==result)
                self.record('published')
                return 'published'
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN)
            if sys.exc_info()[0] is not None:
                # A handled refusal should not leave readable staging behind.
                # Recovery rechecks the recorded identity and never deletes FINAL.
                with contextlib.suppress(Exception):
                    self.recover()


def main():
    os.umask(0o077)
    require(sys.platform=='darwin' and os.getuid()!=0 and len(sys.argv)==2)
    action = sys.argv[1]
    require(action in ('prepare','publish','revoke','recover'))
    root = Path(pwd.getpwuid(os.getuid()).pw_dir)/'Library/Application Support/Caelum'
    inputs = None
    if action in ('prepare', 'publish'):
        inputs = Path.cwd()/'.private'
        require(Path.cwd()==Path(__file__).resolve().parents[1])
        require(root not in inputs.parents and inputs.parent not in root.parents)
        require(stat.S_IMODE(Path.cwd().stat().st_mode)==0o700 and Path.cwd().stat().st_uid==os.getuid())
    job = Export(root, inputs)
    try:
        if action == 'prepare':
            print('Permanent private copy. Anyone with it can read flight numbers indefinitely. Copies cannot be revoked.')
            print('永久私人副本。拥有此文件的任何人都能永久查看航班号，无法撤销。')
        return getattr(job, action)() or 'requested'
    finally:
        job.close()


if __name__=='__main__':
    try:
        outcome = main()
        print(outcome)
        sys.exit(1 if outcome=='uncertain' else 0)
    except Exception:
        print('Stopped. Check private recovery before assuming no copy exists. / 已停止，请先核查私密恢复状态，副本可能已生成。', file=sys.stderr)
        sys.exit(1)
