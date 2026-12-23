# Third-party notices

The [optional database patch](patches/eslint-plugin-drizzle@0.2.3.patch) contains excerpts from [eslint-plugin-drizzle 0.2.3](https://www.npmjs.com/package/eslint-plugin-drizzle/v/0.2.3) by the Drizzle Team, licensed under [Apache 2.0](LICENSES/Apache-2.0.txt).

The patch modifies the update and delete rules to check each write’s own call chain. The [database recipe](docs/recipes/database.md) explains how to apply it. The default application does not install this plugin.
