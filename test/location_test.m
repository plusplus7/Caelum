// Compile with the same flags as bin/location.m. No real provider or user URL.
#define main locationMain
#import "../bin/location.m"
#undef main
#include <assert.h>

int main(void) {
    @autoreleasepool {
        NSURL *url = [NSURL fileURLWithPath:@"/synthetic/" isDirectory:YES];
        NSError *missing = [NSError errorWithDomain:NSCocoaErrorDomain code:NSFileNoSuchFileError userInfo:nil];
        NSError *absent = [NSError errorWithDomain:@"NSFileProviderInternalErrorDomain" code:0
            userInfo:@{NSLocalizedDescriptionKey:@"No valid file provider found from URL file:///synthetic/."}];
        assert(classify(url, YES, @NO, NO, NO, missing, nil, absent) == Local);
        assert(classify(url, YES, nil, NO, NO, missing, nil, absent) == Local);
        assert(classify(url, YES, @YES, NO, NO, missing, nil, absent) == Managed);
        assert(classify(url, YES, nil, YES, NO, missing, nil, absent) == Managed);
        assert(classify(url, YES, nil, NO, YES, nil, nil, nil) == Managed);
        assert(classify(url, YES, nil, NO, NO, missing, @{@"service":@1}, nil) == Managed);
        assert(classify(url, NO, nil, NO, NO, missing, nil, absent) == Unknown);
        assert(classify(url, YES, nil, NO, NO, missing, nil, nil) == Unknown);
        assert(classify(url, YES, nil, NO, NO, nil, nil, absent) == Unknown);
        assert(classify(url, YES, nil, NO, NO, missing, @{}, nil) == Unknown);
        assert(classify(url.URLByDeletingLastPathComponent, YES, nil, NO, NO, missing, nil, absent) == Unknown);
    }
}
