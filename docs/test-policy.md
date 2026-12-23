# Test policy

Wait for observable state. Use fake timers for time-dependent logic and web-first
assertions for browser interactions. Fix intermittent failures at their source.
Review platform skips for a real constraint and suite timeout changes for evidence.

The shared [quality preset](https://github.com/WesleySmits/quality) provides
`wesley/deterministic-tests` and `wesley/no-test-timeout`. Review the cases
syntax checks can miss:

- Renamed imports, custom runner wrappers and indirect sleeps.
- Computed delays and timeouts on fixtures, runner configs and `test.use`.
- Conditional skips with a nonempty but inaccurate explanation.

Keep timing bounds around external operations. A deadline that fails a stalled
request serves a different purpose from a sleep that guesses when it will finish.
