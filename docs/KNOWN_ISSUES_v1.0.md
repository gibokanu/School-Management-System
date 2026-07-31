# Known Issues - v1.0 RC1

| Area         | Issue                                                              | Mitigation                                                                 |
| ------------ | ------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Offline      | Full offline-first sync is not included.                           | Attendance and marks drafts are preserved locally and can be retried.      |
| Restore      | Restore execution is operator-run, not a hosted cloud integration. | Use documented scripts, dry-runs and approval checklist.                   |
| Payments     | External payment gateway reconciliation is out of scope.           | Use manual daily close and immutable receipt reports.                      |
| Report Cards | PDF expansion is not part of Milestone 10.                         | Use report-card data and printable views already present.                  |
| Scale        | Large exports run synchronously.                                   | Use filtered exports during pilot; queue-based exports can be added later. |
