# Contributing

1. Fork the repository and create a branch.
2. Run `node --test tests/engine.test.js`. The tests need no keys, no packages and no internet.
3. Open a pull request that says what changed and why.

To add an enrichment service, write one function in `extension/enrich.js`, add it to `SERVICES`, and add a sample answer to the test "reads each enrichment service".
