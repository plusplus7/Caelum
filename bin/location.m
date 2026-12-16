// Read-only Darwin checks for inherited descriptors. Never print private paths.
#import <Foundation/Foundation.h>
#import <FileProvider/FileProvider.h>
#include <sys/acl.h>
#include <sys/mount.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <unistd.h>

static BOOL safeACL(int fd) {
    acl_t acl = acl_get_fd_np(fd, ACL_TYPE_EXTENDED);
    if (!acl) return errno == ENOENT;
    acl_entry_t entry;
    acl_tag_t tag;
    int next = ACL_FIRST_ENTRY;
    BOOL ok = YES;
    while (acl_get_entry(acl, next, &entry) == 0) {
        if (acl_get_tag_type(entry, &tag) || tag != ACL_EXTENDED_DENY) {
            ok = NO;
            break;
        }
        next = ACL_NEXT_ENTRY;
    }
    if (ok && errno != EINVAL && errno != ENOENT) ok = NO;
    acl_free(acl);
    return ok;
}

typedef enum { Unknown, Managed, Local } Membership;

// NoSuchFile alone also covers provider items awaiting an identifier. Require
// the separate services lookup to positively report no provider for this URL.
// The observed macOS diagnostic is version-specific. Changed results fail closed.
static Membership classify(NSURL *url, BOOL queried, NSNumber *cloud, BOOL ubiquitous,
                           BOOL identified, NSError *lookup, NSDictionary *services, NSError *error) {
    if (ubiquitous || cloud.boolValue || identified || services.count) return Managed;
    if (!queried || services || ![lookup.domain isEqual:NSCocoaErrorDomain] ||
        lookup.code != NSFileNoSuchFileError) return Unknown;
    NSString *absent = [NSString stringWithFormat:@"No valid file provider found from URL %@.", url];
    if (![error.domain isEqual:@"NSFileProviderInternalErrorDomain"] || error.code != 0 ||
        ![error.userInfo[NSLocalizedDescriptionKey] isEqual:absent]) return Unknown;
    // A successful resource query can return nil on ordinary APFS. Only accept
    // it with the negative manager check and corroborated nonmembership above.
    return Local;
}

static Membership membership(NSURL *url) {
    NSFileManager *manager = NSFileManager.defaultManager;
    NSNumber *cloud = nil;
    BOOL queried = [url getResourceValue:&cloud forKey:NSURLIsUbiquitousItemKey error:nil];
    BOOL ubiquitous = [manager isUbiquitousItemAtURL:url];
    if (ubiquitous || cloud.boolValue) return Managed;
    dispatch_semaphore_t done = dispatch_semaphore_create(0);
    __block Membership result = Unknown;
    [NSFileProviderManager getIdentifierForUserVisibleFileAtURL:url
        completionHandler:^(NSString *item, NSString *domain, NSError *lookup) {
            if (item || domain) {
                result = Managed;
                dispatch_semaphore_signal(done);
                return;
            }
            [manager getFileProviderServicesForItemAtURL:url
                completionHandler:^(NSDictionary *services, NSError *error) {
                    result = classify(url, queried, cloud, ubiquitous, NO, lookup, services, error);
                    dispatch_semaphore_signal(done);
                }];
        }];
    return dispatch_semaphore_wait(done, dispatch_time(DISPATCH_TIME_NOW, 3*NSEC_PER_SEC)) ? Unknown : result;
}

int main(int argc, char **argv) {
    @autoreleasepool {
        if (argc < 3) return 1;
        for (int i = 2; i < argc; ++i) {
            int fd = atoi(argv[i]);
            if (!safeACL(fd)) return 1;
            if (strcmp(argv[1], "location")) continue;
            char path[PATH_MAX];
            struct statfs fs;
            if (fcntl(fd, F_GETPATH, path) || fstatfs(fd, &fs) ||
                strcmp(fs.f_fstypename, "apfs") || !(fs.f_flags & MNT_LOCAL) ||
                (fs.f_flags & MNT_REMOVABLE)) return 1;
            NSURL *url = [NSURL fileURLWithFileSystemRepresentation:path isDirectory:YES relativeToURL:nil];
            NSNumber *internal = nil, *removable = nil;
            if (![url getResourceValue:&internal forKey:NSURLVolumeIsInternalKey error:nil] ||
                !internal.boolValue ||
                ![url getResourceValue:&removable forKey:NSURLVolumeIsRemovableKey error:nil] ||
                !removable || removable.boolValue ||
                membership(url) != Local) return 1;
            struct stat held, current;
            if (fstat(fd, &held) || lstat(path, &current) ||
                held.st_dev != current.st_dev || held.st_ino != current.st_ino) return 1;
        }
        return 0;
    }
}
