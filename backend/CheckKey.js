// The release check's read-only key (security, 2026-11-18): only its SHA-256
// is here. The key itself is a random 32-byte value kept outside this
// repository, in the owner's private env file (PERU_CHECK_KEY). Publishing
// the hash gives nothing away. Under this key the backend answers only load,
// rev, history and migrate (Actions.js dispatch_), and its load leaves out
// the e-Transfer addresses.
// Empty until this trip has its own check key: the copy carried the Chicago
// app's hash, and this backend must never take another app's key. With it
// empty no key is the check key (Pure.js keyHolder needs 64 hex characters).
var CHECK_KEY_HASH = "ff6dd62718aa9f8ba2a38c38beebdf2073733094e510a685919f43c5084b577b";
