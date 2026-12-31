# Contributing

## Licensing

Xcreener uses two licenses. See [License](README.md#license) for which directories use which.

Before your first pull request is merged, you must sign the [Contributor License Agreement](CLA.md). It lets the maintainer keep publishing Xcreener on app stores, whose terms conflict with the AGPL, and offer commercial licenses next to the AGPL. You keep the copyright on your work. To sign, comment on your pull request:

> I have read the CLA Document and I hereby sign the CLA

The Xcreener name and logo are not covered by the code licenses: see [TRADEMARKS.md](TRADEMARKS.md).

## Find something to work on

Issues labeled [`good first issue`](https://github.com/manuelebeh/xcreener/labels/good%20first%20issue) or [`help wanted`](https://github.com/manuelebeh/xcreener/labels/help%20wanted) are open to everyone. For a new feature or a large change, open an issue first and wait for a maintainer to agree on the scope.

New issues start with `status:triage`. Maintainers then set the priority, and the severity for a bug. The full list of labels is in [`.github/labels.json`](.github/labels.json).

## Workflow

1. Set up the repo with the steps in the [README](README.md#getting-started), then run `mise run install-hooks`.
2. Branch from `main` and open a pull request. Keep it small and focused on one change. Pull requests are squash-merged, so the PR title must follow Conventional Commits. The `js`, `rust`, `security` and `cla` checks must pass and review threads must be resolved before merging.
3. Follow [`AGENTS.md`](AGENTS.md) for code style and the architecture rules of the app you touch.
4. Write commits in [Conventional Commits](https://www.conventionalcommits.org/) format. The commit-msg hook checks it.
5. Run `./test.sh` before opening the pull request.

## Security issues

Do not open a public issue for a vulnerability. Follow [SECURITY.md](SECURITY.md).
