"""Only generated evidence and a disposable APFS directory. No host export roots."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path('bin').resolve()))
import private_export as writer


def digest(data):
    return hashlib.sha256(data).hexdigest()


class Export(unittest.TestCase):
    def setUp(self):
        self.fixture()

    def fixture(self, statusless=False):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name).resolve()
        os.chmod(self.root, 0o700)
        self.out = self.root/'PrivateExports'
        self.out.mkdir(mode=0o700)
        self.authority = self.root/'Review'
        self.authority.mkdir(mode=0o700)
        self.inputs = self.root/'source'
        self.inputs.mkdir(mode=0o700)
        self.target = self.out/'Caelum.html'
        self.csv = b'departure_date,departure_airport,arrival_airport,status,airline,flight_number\n2024-01-01,HND,SIN,flown,NH,NH007\n2024-01-02,HND,SIN,flown,NH,NH909\n'
        if statusless:
            self.csv = self.csv.replace(b',status,',b',').replace(b',flown,',b',')
        plan = b'{"pairs":[],"repeats":[]}'
        self.write(self.inputs/'input.csv', self.csv)
        self.write(self.inputs/'review.json', plan)
        self.d12 = dict(source=digest(self.csv), decisions=digest(plan), mapping=None,
                        receipt=digest(b'prior verified receipt'), pairs=[])
        self.history = dict(d12=self.d12, eligibility=dict(generation=digest(b'approved evidence'),
                            cutoff='2024-01-01', rules='v2-inclusive-utc', attest=statusless))
        receipt = json.dumps(dict(reference='#262 D12',source=digest(self.csv),decisions=digest(plan),mapping=None,pairs=[])).encode()
        self.write(self.authority/'decision-receipt.json',receipt)
        self.d12['receipt'] = digest(receipt)
        generation = json.dumps(dict(reference='#274',receipt=digest(receipt),cutoff='2024-01-01',rules='v2-inclusive-utc',attest=statusless)).encode()
        self.write(self.authority/'eligibility.json',generation)
        self.history['eligibility']['generation'] = digest(generation)
        self.write(self.authority/'history.json', json.dumps(self.history).encode())
        self.write(self.authority/'ledger', b'')
        if not statusless:
            self.open_case()

    def open_case(self):
        self.job = writer.Export(self.root, self.inputs)
        self.addCleanup(self.job.close)
        self.job.prepare()
        self.approval = json.loads((self.authority/'request.json').read_bytes())
        self.approval.update(allow=True, localOnly=True, permanent=True)
        self.approve()

    def write(self, path, data):
        path.write_bytes(data)
        path.chmod(0o600)

    def approve(self):
        self.write(self.authority/'approval.json', json.dumps(self.approval).encode())

    def test_duplicate_proofs(self):
        for name, fields in [
            ('history', b'"attest":false,"attest":true'),
            ('history', b'"attest":true,"attest":false'),
            ('eligibility', br'"a\u0074test":false,"attest":true'),
            ('eligibility', b'"attest":true,"attest":false'),
            ('eligibility', b'"attest":true,"attest":true'),
            ('receipt', br'"refere\u006ece":"other","reference":"#262 D12"'),
            ('plan', b'"pairs":[],"pairs":[]'),
            ('mapping', br'"rules":[{"secret":1,"secr\u0065t":2}]'),
        ]:
            with self.subTest(name=name, fields=fields):
                self.fixture(statusless=True)
                # Pin the exact ambiguous bytes throughout the synthetic chain.
                # Digest mismatches must not mask last-member-wins decoding.
                if name=='plan':
                    plan = b'{'+fields+b',"repeats":[]}'
                    self.write(self.inputs/'review.json', plan)
                    self.d12['decisions'] = digest(plan)
                if name=='mapping':
                    mapping = b'{'+fields+b'}'
                    self.write(self.inputs/'import.mapping.json', mapping)
                    self.d12['mapping'] = digest(mapping)
                old = dict(self.d12, reference='#262 D12')
                del old['receipt']
                receipt = writer.encode(old)
                if name=='receipt':
                    receipt = receipt.replace(b'"reference":"#262 D12"', fields)
                self.write(self.authority/'decision-receipt.json', receipt)
                self.d12['receipt'] = digest(receipt)
                era = self.history['eligibility']
                record = dict(era, reference='#274', receipt=digest(receipt))
                del record['generation']
                generation = writer.encode(record)
                if name=='eligibility':
                    generation = generation.replace(b'"attest":true', fields)
                self.write(self.authority/'eligibility.json', generation)
                era['generation'] = digest(generation)
                history = writer.encode(self.history)
                if name=='history':
                    history = history.replace(b'"attest":true', fields)
                self.write(self.authority/'history.json', history)
                job = writer.Export(self.root, self.inputs)
                self.addCleanup(job.close)
                with self.assertRaisesRegex(ValueError, '^duplicate JSON member$'):
                    job.prepare()
                self.assertFalse((self.authority/'request.json').exists())
                self.assertEqual((self.authority/'ledger').read_bytes(), b'')

    def test_duplicate_approval(self):
        for fields in [b'"allow":false,"allow":true', b'"allow":true,"allow":false',
                       br'"perman\u0065nt":false,"permanent":true',
                       b'"localOnly":true,"localOnly":true']:
            with self.subTest(fields=fields):
                self.fixture()
                raw = writer.encode(self.approval)
                key = fields.split(b',')[1].split(b':')[0]
                self.write(self.authority/'approval.json', raw.replace(key+b':true', fields))
                with self.assertRaisesRegex(ValueError, '^duplicate JSON member$'):
                    self.job.publish()
                self.assertFalse(list(self.out.iterdir()))
                self.assertEqual(self.job.recover(), 'no-stage')

    def test_duplicate_revalidation(self):
        def change(step):
            if step=='before':
                raw = writer.encode(self.approval)
                self.write(self.authority/'approval.json', b'{"allow":false,'+raw[1:])
        self.job.barrier = change
        with self.assertRaisesRegex(ValueError, '^duplicate JSON member$'):
            self.job.publish()
        self.assertFalse(list(self.out.iterdir()))
        self.assertEqual(self.job.recover(), 'abandoned')

    def test_duplicate_request(self):
        path = self.authority/'request.json'
        raw = b'{"nonce":"other",'+path.read_bytes()[1:]
        self.write(path, raw)
        with self.job.locked():
            # Exercise parsing even with a matching synthetic request commitment.
            self.job.events[0]['request'] = digest(raw)
            with self.assertRaisesRegex(ValueError, '^duplicate JSON member$'):
                self.job.approved()

    def test_unique_members_per_object(self):
        self.assertEqual(writer.decode_record(br'[{"allow":true},{"a\u006clow":false}]'),
                         [{'allow':True}, {'allow':False}])

    def test_duplicate_ledger(self):
        ledger = self.authority/'ledger'
        self.write(ledger, b'{"previous":"",'+ledger.read_bytes()[1:])
        with self.assertRaisesRegex(ValueError, '^duplicate JSON member$'):
            self.job.publish()
        self.assertFalse(list(self.out.iterdir()))

    def test_statusless(self):
        self.fixture(statusless=True)
        path = self.authority/'eligibility.json'
        record = json.loads(path.read_bytes())
        for invalid in [1, 1.0, 0, None, 'true', '1', False]:
            with self.subTest(invalid=invalid):
                raw = json.dumps(dict(record, attest=invalid)).encode()
                self.write(path,raw)
                self.history['eligibility']['generation'] = digest(raw)
                self.write(self.authority/'history.json',json.dumps(self.history).encode())
                job = writer.Export(self.root,self.inputs)
                try:
                    with self.assertRaises(ValueError):
                        job.prepare()
                finally:
                    job.close()
                self.assertFalse((self.authority/'request.json').exists())
        raw = json.dumps(record).encode()
        self.write(path,raw)
        self.history['eligibility']['generation'] = digest(raw)
        self.write(self.authority/'history.json',json.dumps(self.history).encode())
        self.open_case()
        self.assertEqual(self.job.publish(),'published')

    def fresh(self, action):
        code = """import sys
from pathlib import Path
sys.path.insert(0,'bin')
from private_export import Export
job = Export(Path(sys.argv[1]),None)
print(getattr(job,sys.argv[2])())
"""
        return subprocess.check_output([sys.executable,'-B','-c',code,self.root,action],text=True).strip()

    def test_detached_revoke(self):
        def move(step):
            if step=='staged':
                self.inputs.rename(self.root/'moved')
                self.out.rename(self.root/'old')
                self.assertEqual(self.fresh('revoke'),'revoked')
                self.assertEqual(self.fresh('recover'),'uncertain')
        self.job.barrier=move
        with self.assertRaises(ValueError):
            self.job.publish()
        self.assertEqual(self.fresh('revoke'),'revoked')
        (self.root/'old').rename(self.out)
        self.assertEqual(self.fresh('recover'),'abandoned')
        self.assertFalse(list(self.out.iterdir()))
        (self.root/'moved').rename(self.inputs)
        other = writer.Export(self.root,self.inputs)
        self.addCleanup(other.close)
        with self.assertRaises(ValueError):
            other.publish()

    def replaced_parent(self, step):
        self.crash(step)
        path, = self.out.iterdir()
        original = path.stat().st_ino
        self.out.rename(self.root/'old')
        self.out.mkdir(mode=0o700)
        (self.root/'old'/path.name).rename(path)
        self.inputs.rename(self.root/'moved')
        self.assertEqual(self.fresh('recover'),'uncertain')
        self.assertEqual(path.stat().st_ino,original)
        path.rename(self.root/'old'/path.name)
        self.out.rmdir()
        (self.root/'old').rename(self.out)
        self.assertEqual(self.fresh('recover'),'published' if step=='after' else 'abandoned')

    def test_replaced_stage_parent(self):
        self.replaced_parent('before')

    def test_replaced_final_parent(self):
        self.replaced_parent('after')

    def test_provider_change(self):
        native = writer.native
        for phase in ('prestage', 'before'):
            with self.subTest(phase=phase):
                self.fixture()
                refuse = phase=='prestage'
                def barrier(step):
                    nonlocal refuse
                    if step==phase:
                        refuse=True
                def check(mode,*fds):
                    if refuse and mode=='location' and self.job.out in fds:
                        raise ValueError('provider membership unresolved')
                    native(mode,*fds)
                self.job.barrier=barrier
                with patch.object(writer,'native',check):
                    with self.assertRaisesRegex(ValueError,'membership unresolved'):
                        self.job.publish()
                self.assertFalse(self.target.exists())
                if phase=='before':
                    self.assertEqual(self.fresh('recover'),'abandoned')
                self.assertFalse(list(self.out.iterdir()))

    def test_projection(self):
        self.job.publish()
        import re, base64
        data = json.loads(base64.b64decode(re.search(b'id="payload" hidden>([^<]+)', self.target.read_bytes())[1]))
        self.assertEqual(data['slots'], [[{'number':'NH007'}]])
        self.assertEqual(self.target.stat().st_mode & 0o777, 0o600)
        self.assertEqual(self.job.revoke(), 'published')
        self.target.unlink()
        with self.assertRaises(Exception):
            self.job.publish()

    def test_missing_proof(self):
        (self.authority/'history.json').unlink()
        with self.assertRaises(Exception):
            self.job.publish()
        self.assertFalse(self.target.exists())

    def test_replacement(self):
        self.write(self.inputs/'input.csv',self.csv.replace(b'007',b'099'))
        self.approval['source'] = digest((self.inputs/'input.csv').read_bytes())
        self.approve()
        with self.assertRaises(Exception):
            self.job.publish()
        self.assertFalse(self.target.exists())

    def test_missing_ledger(self):
        (self.authority/'ledger').unlink()
        with self.assertRaises(FileNotFoundError):
            self.job.publish()

    def test_truncated_tail(self):
        ledger=self.authority/'ledger'
        prefix=ledger.read_bytes()
        self.approval['purpose']='legacy'
        self.approve()
        with self.assertRaises(ValueError):
            self.job.publish()
        ledger.write_bytes(prefix)
        self.approval['purpose']='one-private-numbered-html'
        self.approve()
        with self.assertRaises(FileExistsError):
            self.job.publish()

    def test_unknown_sync(self):
        self.approval['localOnly']=False
        self.approve()
        with self.assertRaises(ValueError):
            self.job.publish()

    def test_wrong_destination(self):
        self.approval['name']='other.html'
        self.approve()
        with self.assertRaises(ValueError):
            self.job.publish()

    def test_recomputed_decisions(self):
        self.write(self.inputs/'review.json', b'{"repeats":[],"pairs":[]}')
        with self.assertRaises(ValueError):
            self.job.publish()

    def test_missing_generation(self):
        (self.authority/'eligibility.json').unlink()
        with self.assertRaises(FileNotFoundError):
            self.job.publish()

    def test_midnight_expansion(self):
        self.history['eligibility']['cutoff']='2024-01-02'
        self.write(self.authority/'history.json',json.dumps(self.history).encode())
        with self.assertRaises(ValueError):
            self.job.publish()

    def test_symlink(self):
        (self.inputs/'input.csv').rename(self.inputs/'other')
        (self.inputs/'input.csv').symlink_to('other')
        with self.assertRaises(OSError):
            self.job.publish()

    def test_acl(self):
        subprocess.run(['chmod','+a','everyone allow read',str(self.out)],check=True)
        with self.assertRaises(subprocess.CalledProcessError):
            self.job.publish()

    def test_collision(self):
        def race(step):
            if step=='before':
                self.write(self.target,b'keep')
        self.job.barrier=race
        with self.assertRaises(OSError):
            self.job.publish()
        self.assertEqual(self.job.recover(),'abandoned')
        self.assertEqual(self.target.read_bytes(),b'keep')

    def test_swap(self):
        def swap(step):
            if step=='before':
                self.out.rename(self.root/'old')
                self.out.mkdir(mode=0o700)
        self.job.barrier=swap
        with self.assertRaises(ValueError):
            self.job.publish()
        self.assertFalse(self.target.exists())
        self.assertFalse((self.root/'old'/self.target.name).exists())

    def test_stage_substitution(self):
        def replace(step):
            if step=='before':
                stage=next(self.out.iterdir())
                stage.unlink()
                self.write(stage,b'keep')
        self.job.barrier=replace
        with self.assertRaises(ValueError):
            self.job.publish()
        with self.assertRaises(ValueError):
            self.job.recover()
        self.assertEqual(next(self.out.iterdir()).read_bytes(),b'keep')

    def crash(self, step):
        pid=os.fork()
        if pid==0:
            job=writer.Export(self.root,self.inputs)
            job.barrier=lambda current: os._exit(42) if current==step else None
            job.publish()
            os._exit(1)
        self.assertEqual(os.waitpid(pid,0)[1],42<<8)
        with self.assertRaises(ValueError):
            self.job.publish()

    def test_before(self):
        self.crash('before')
        self.assertEqual(self.job.recover(),'abandoned')
        self.assertFalse(list(self.out.iterdir()))

    def test_after(self):
        self.crash('after')
        self.assertEqual(self.job.recover(),'published')
        self.assertTrue(self.target.read_bytes().endswith(b'</html>'))

    def test_uncertain(self):
        self.crash('after')
        self.target.unlink()
        self.assertEqual(self.job.recover(),'uncertain')

    def test_revocation_first(self):
        def race(step):
            if step=='staged':
                other=writer.Export(self.root,self.inputs)
                self.addCleanup(other.close)
                with self.assertRaises(ValueError):
                    other.publish()
                with self.assertRaises(BlockingIOError):
                    other.recover()
                self.assertEqual(other.revoke(),'revoked')
        self.job.barrier=race
        with self.assertRaises(ValueError):
            self.job.publish()
        self.assertEqual(self.job.recover(),'abandoned')
        self.assertFalse(self.target.exists())

    def test_publication_first(self):
        import threading
        other=writer.Export(self.root,self.inputs)
        self.addCleanup(other.close)
        result=[]
        ready=threading.Event()
        def revoke():
            ready.set()
            result.append(other.revoke())
        thread=threading.Thread(target=revoke)
        def race(step):
            if step=='before':
                thread.start()
                ready.wait(2)
                thread.join(.1)
                self.assertTrue(thread.is_alive())
        self.job.barrier=race
        self.assertEqual(self.job.publish(),'published')
        thread.join(5)
        self.assertEqual(result,['published'])


if __name__=='__main__':
    unittest.main()
