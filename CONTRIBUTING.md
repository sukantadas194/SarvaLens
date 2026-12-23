# Contributing

1. Fork the repository and create a branch.
2. Run `python -m pytest -q`. The tests need no keys and no internet.
3. Open a pull request that says what changed and why.

To add an enrichment service, write one function in `engine/enrich.py`, add it to `SERVICES`, and add a sample answer to `test_each_service_is_read_correctly`.
