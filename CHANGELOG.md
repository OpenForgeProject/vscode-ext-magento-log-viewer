# Changelog

All notable changes to the "magento-log-viewer" extension will be documented in this file.

## Next release

## [1.31.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.30.4...v1.31.0) (2026-12-17)


### Features

* **agent:** let AI agents list the Magento log files ([d19656e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d19656eaf9dc63911ffca368a32b7d9defa9c5be))
* **agent:** let AI agents read a whole Magento log entry ([d281548](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d281548fc6b2e0a917488dfcb53b88597c77b67c))
* **agent:** let AI agents read the Magento error reports ([db8786b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/db8786b9af7530502058c9e12fb2c01b0a0cc70d))
* **agent:** let AI agents search the Magento log entries ([cdce178](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cdce178de92eb318e3a9581299997e3e6d9444ee))
* **agent:** let AI agents summarize the problems in the Magento logs ([e7538a2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e7538a21375ed0624650680227b66231f2ac2179))


### Bug Fixes

* **activation:** register tailing and report commands for first-run setup ([3fe792d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3fe792d4c5485b5f09d92a1b1a0ac6c0d066d0ea))
* **agent:** apply text and regex filters to the masked text ([93fe39d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/93fe39dad72ddebed5b879c0e7fbc23473ec1387))
* **agent:** do not follow a log or report directory that leads out of the project ([7e6075b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7e6075b43deb37c3fd8df22b83ec5d029e3d75ab))
* **agent:** show text from a model or a log safely in confirmations and answers ([0c25ee6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/0c25ee68f2036c41a2da669d25e5cc70f4e8d2d5))
* **agent:** stop regular expressions and scans that run for too long ([1d19636](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1d1963668e74cee55ef3677ae4d4f0865a5dcb16))
* **aiAnalysis:** let the user review log text before it is sent to chat ([55f79d9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/55f79d9ac910dbb76adcc3108145579605b891c7))
* **badge:** keep badge and status bar up to date ([97e51dc](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/97e51dc9d3a74446dfa5f5c2665773d458964c16))
* **cleanup:** align defaults and hints with the settings and stop leaking disposables ([9ddd1c1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9ddd1c1510e478d2fb3942c8056a0e93806ae29b))
* **deps:** align @types/vscode with engines.vscode so vsce can package ([f164297](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f16429718a7629e5965cc255b7df06f223bc21c9))
* **deps:** patch glob and minimatch vulnerabilities in dev dependencies ([#277](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/277)) ([1be9b40](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1be9b403d8eeea3737b8fbd188a76ebaf1880c54))
* **deps:** pin typescript to 6.x until typescript-eslint supports 7 ([faed693](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/faed69380cc3a7d36b82c526b63f573fc2dee6f3))
* **files:** clear log and report files without stopping at the first error ([b3f8d5d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b3f8d5dddd7368988253eed7d1dfa9a8fd69b600))
* **logEntry:** do not let an entry head reach over line breaks ([e6f480c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e6f480cb7c65714754702b42c332e7a832bae311))
* **logViewer:** assign topics by whole words and ignore bogus prefixes ([3026439](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/30264395d326b9d13b52036f1173c5d68dff34b1))
* **logViewer:** detect log entries by their entry head only ([a791202](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a791202b5aa14b9905779db0c12e42caa7109fcd))
* **logViewer:** list entries in file order when they are not grouped ([03fa8a1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/03fa8a19cd89f2c76f0551bb53c7548a178dcb43))
* **logViewer:** stop rewriting log text when building tree items ([238427d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/238427d7d7bce7a2b47fe388e052ca4d05eef48a))
* **manifest:** declare workspace trust and virtual workspace support ([20f341f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/20f341f021e13ee41ebcab834e612e39e9c2cb1c))
* **manifest:** hide unusable commands from the command palette ([492ac6b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/492ac6bf11efbcceca4b36c7c421ac8aebcfe37f))
* **notifications:** do not miss alert patterns after startup or rotation ([378866b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/378866bd4931a3a182e9a7462a447cd9ff445dc7))
* **notifications:** notify about error-level entries independent of the search ([cc331e3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cc331e33ede4f813b570bd206731614be6890b1c))
* **notifications:** throttle error notifications per log file ([89788a7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/89788a7ae67e2622f0820dbe98e92ef3c8a0bb5d))
* **reports:** recognize api reports on Windows paths ([477672c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/477672c2e9a4bcb197cfb810f990252525a2f630))
* **reports:** watch report files in all subfolders ([8bd52b4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8bd52b4af919b33e20a02b6c65cd150ec57ad32a))
* **search:** return consistent results for regex searches ([6269d5b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6269d5b30878dfc4c52b25cfd24f067579094c42))
* **settings:** apply search and grouping settings without a reload ([82bf1d3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/82bf1d3611136bd45e6b09644561057901f99922))
* **settings:** remove the unused enableRealTimeTailing setting ([9b4eaa1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9b4eaa1402726854088cb838bef3f96f79d8fada))
* **tailing:** do not read the same lines twice when update checks overlap ([d70ba89](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d70ba8907988b408e668b1fe1fd54f14ecfa3249))
* **tailing:** keep tailed files persisted across sessions ([09ef7ed](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/09ef7ed87ab99f8b4268002dd8b789050a62acfa))
* **tailing:** resume tailing after a log file is truncated or rotated ([7bce919](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7bce9198eea6dcfa4df4370ae474c80eae5e253e))


### Performance Improvements

* **logViewer:** cache log entry counts per file version ([8178dd1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8178dd1ff457d68bb3596abb61a9513b9e2e8ee9))
* **logViewer:** count only the appended entries of a growing log file ([44bbcb7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/44bbcb7aae52ca15e89ce9daf558e0da25034084))
* **logViewer:** group log file entries only when a file is expanded ([57b2c85](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/57b2c850cff8aad8d6d821f982c7c7713725db94))
* **logViewer:** throttle tree refreshes ([5557e7f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5557e7f7336d9dc8b05c56a7e5f0c4af9f897eda))


### Documentation

* describe the AI agent tools ([99858ed](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/99858edd8a04940b6d3237e0f06060bae6f15943))
* **readme:** fix corrupted characters in two headings ([dde78a6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/dde78a6210c59a0f87163bb6d65f394fb752f1f9))


### Code Refactoring

* **logEntry:** expose the timestamp and channel of a log entry ([b6266ef](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b6266ef812407daa6cc884cfc8a0b80284bd8aa5))
* **notifications:** split the long notification functions ([5278da6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5278da6681a54d6e2e36d18af5cdc6fdb734b780))


### Maintenance

* **agent:** add a path sandbox for reading log and report files ([9563edf](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9563edf20e3544be0f3d572b0a9e708753113900))
* **agent:** add filters for levels, text, regex and time ranges ([b164bdd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b164bdd346718f27ec334fb2507f8598a0e1e333))
* **agent:** add masking of sensitive values in text shown to agents ([d62280c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d62280cbafa4e42a682619efc94a29ddfe349c7e))
* **agent:** add reading of log entries from newest to oldest ([80ec477](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/80ec477a9bd4825a22760f51183c396bd9edfb23))
* **deps-dev:** bump @types/node from 26.6.11 to 26.6.12 ([#267](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/267)) ([b245dbe](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b245dbe8adc30cd8d18db09b8df8146407b681b3))
* **deps-dev:** bump @types/node from 26.6.6 to 26.6.11 ([#263](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/263)) ([87e7ed7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/87e7ed7c0f2cf40c23e7a214554885818b13f585))
* **deps-dev:** bump @types/vscode from 1.145.0 to 1.146.0 ([#256](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/256)) ([98f9b63](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/98f9b6306e05871c99889821e911b98098784267))
* **deps-dev:** bump @types/vscode from 1.146.0 to 1.150.0 ([#266](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/266)) ([579fd79](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/579fd79746c0e0c23de4b2c840d2d6792c935a7b))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#255](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/255)) ([0dc437b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/0dc437b08b1a7e71bb108f08a909428ec9169bf2))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#258](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/258)) ([cdde325](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cdde32533a37f0479db8b6c69d9ce2a1579f4f43))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#262](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/262)) ([f33f3c0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f33f3c0f2752a69a7bca462a8388b23a435f2ea5))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#270](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/270)) ([f57a754](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f57a7549cbdf947c545fc70277ef01834eeeb030))
* **deps-dev:** bump @typescript-eslint/parser from 8.72.1 to 8.72.2 ([#254](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/254)) ([9480f51](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9480f517a1a24a0067b33346ee3f779269108071))
* **deps-dev:** bump @typescript-eslint/parser from 8.73.0 to 8.74.0 ([#261](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/261)) ([e244043](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e244043909cad453d7359c6da22be83ebad557de))
* **deps-dev:** bump @typescript-eslint/parser from 8.74.0 to 8.75.0 ([#269](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/269)) ([f3175c9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f3175c96da8806c7b04ea370bf430b60368cff04))
* **deps-dev:** bump @vscode/test-cli from 0.0.15 to 0.0.16 ([#268](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/268)) ([8040b43](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8040b4376cab724f10b8cd4101dbf1bd42efb294))
* **deps-dev:** bump cross-spawn ([#264](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/264)) ([24e15f2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/24e15f2d63abb97e4c3dc04147f253237483ef26))
* **deps-dev:** bump eslint from 10.14.0 to 10.15.0 ([#257](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/257)) ([88d55e1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/88d55e18f7e4953e30c480b6d67b940598236700))
* **deps-dev:** bump eslint from 10.15.0 to 10.17.0 ([#275](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/275)) ([6084559](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/60845594e36c63449ef0f7a4cd38632b44066bcf))
* **deps-dev:** bump webpack from 5.112.2 to 5.113.0 ([#260](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/260)) ([f87918e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f87918e37935eb2538536ba79fad6af5ff574539))
* **deps-dev:** bump webpack-cli from 7.3.1 to 7.3.3 ([#271](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/271)) ([e1ebb52](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e1ebb5271eb32dcf46a3b5587b4e53ae57d38ac1))
* **test:** add the SPDX license header to the older test files ([131223e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/131223e92a0c6d3be874275a0fd917793af85da9))

## [1.30.4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.30.3...v1.30.4) (2026-11-09)


### Maintenance

* **deps-dev:** bump @types/node from 26.6.5 to 26.6.6 ([#247](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/247)) ([3a83789](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3a83789aba2be4491ce7df1c40bfbaa5492435c2))
* **deps-dev:** bump @types/vscode from 1.140.0 to 1.144.0 ([#246](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/246)) ([a4b8b5d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a4b8b5db2148cdfccaed6fb4178f2b73801a4f76))
* **deps-dev:** bump @types/vscode from 1.144.0 to 1.145.0 ([#251](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/251)) ([ecfc6a6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ecfc6a69a2a24e8bb27f3888f7e63d24e85c7fa7))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#240](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/240)) ([577bff5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/577bff5b09756c3e95a93985e09bf3da25301a8c))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#249](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/249)) ([50a69ea](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/50a69ea7bd502e9bd52645be9a77afa1e31d3c24))
* **deps-dev:** bump @typescript-eslint/parser from 8.72.0 to 8.72.1 ([#245](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/245)) ([ccae387](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ccae3878c0a37fe2c93b8c8ca9801780fc25f1e7))
* **deps-dev:** bump eslint from 10.12.0 to 10.13.0 ([#243](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/243)) ([f109342](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f10934272cf36eb21323fbb146a31155cfe8f891))
* **deps-dev:** bump eslint from 10.13.0 to 10.14.0 ([#252](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/252)) ([14d6f57](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/14d6f5744a5a51818a217110d10c852aff1b9522))
* **deps-dev:** bump fast-uri ([#244](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/244)) ([c36a81a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c36a81a8f24ed324c0e17d13f3e9bb700b74865f))
* **deps-dev:** bump typescript from 6.0.3 to 7.0.2 ([#242](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/242)) ([8fca9ec](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8fca9ecb7ee74c88237a1d6d7caa56f315279884))
* **deps-dev:** bump webpack from 5.112.0 to 5.112.1 ([#239](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/239)) ([ae2a6b9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ae2a6b922b0fff4a7d87cf904aa400817c9482a8))
* **deps-dev:** bump webpack from 5.112.1 to 5.112.2 ([#248](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/248)) ([eb0dd52](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/eb0dd52cad09d946b7476902050f99db4887b0da))
* **deps-dev:** bump webpack-cli from 7.2.3 to 7.3.1 ([#250](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/250)) ([2407de3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2407de3aee713c2f9906805eb3612fd1238adcf2))

## [1.30.3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.30.2...v1.30.3) (2026-10-20)


### Bug Fixes

* **deps:** align engines.vscode with @types/vscode to unblock publish ([#237](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/237)) ([a62b8b2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a62b8b2aeaff27f95cbbc68e0dd273234db805b5))

## [1.30.2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.30.1...v1.30.2) (2026-10-20)


### Bug Fixes

* Magento root resolution for workspace-scoped and Windows paths ([#235](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/235)) ([3932d60](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3932d604a66ad09b0dbcc7007956385f188adf13))


### Maintenance

* **deps-dev:** bump @types/node from 18.19.130 to 26.6.4 ([#224](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/224)) ([153615b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/153615ba219ea82cd627c8a35b89b9132c7a7298))
* **deps-dev:** bump @types/node from 26.6.4 to 26.6.5 ([#229](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/229)) ([26eec0c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/26eec0ce9e4b7e1b613e0ebcdce653cc41eea148))
* **deps-dev:** bump @types/vscode from 1.138.0 to 1.140.0 ([#225](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/225)) ([b0c77a7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b0c77a7ca4e0416b273a920ebb4529cc0dac5959))
* **deps-dev:** bump @typescript-eslint/eslint-plugin from 8.71.0 to 8.71.2 ([#233](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/233)) ([8e1eacc](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8e1eacc6fd321b16830981f4503e236e54e4f72f))
* **deps-dev:** bump @typescript-eslint/parser from 8.71.0 to 8.71.1 ([#227](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/227)) ([2fa2a93](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2fa2a936e8c73633ae0a8bd79663504309bf04ac))
* **deps-dev:** bump @typescript-eslint/parser from 8.71.1 to 8.71.2 ([#232](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/232)) ([86386f7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/86386f72b11796e1fcbc12ff9be7c49859592d3a))
* **deps-dev:** bump eslint from 10.11.0 to 10.12.0 ([#228](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/228)) ([70e1150](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/70e1150027ef648322301e11c00fcfd6a3ddeef3))
* **deps-dev:** bump typescript from 5.9.3 to 7.0.2 ([#226](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/226)) ([61f1692](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/61f1692d9069b32387d4a035f59aced5c15c97c6))
* **deps-dev:** bump webpack from 5.111.1 to 5.112.0 ([#231](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/231)) ([2fc0884](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2fc0884acedcbe2da34652868b863ad2e63c9ad2))

## [1.30.1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.30.0...v1.30.1) (2026-09-28)


### Bug Fixes

* **deps:** resolve TypeScript peer conflict and simplify test workflow checkout ([#221](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/221)) ([#222](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/222)) ([d323c26](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d323c268420f14b423d7c045e51481647c76985e))


### Maintenance

* **deps-dev:** bump @types/node from 26.6.1 to 26.6.2 ([#217](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/217)) ([df2a859](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/df2a859cdb4cd16598f5cfae621ed14ddff0287c))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#219](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/219)) ([7bac52e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7bac52e29379c7d15e55c66beef2269f51d200d8))
* **deps-dev:** bump @typescript-eslint/parser from 8.70.0 to 8.70.1 ([#216](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/216)) ([579521e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/579521e79d14ffbdc977f1eed171ec2fa24ab46f))
* **deps-dev:** bump eslint from 10.10.0 to 10.11.0 ([#220](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/220)) ([528deb2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/528deb2308617c5ef9ed890349f24088cf41489d))
* **deps-dev:** bump webpack from 5.111.0 to 5.111.1 ([#218](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/218)) ([41f6b77](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/41f6b773cd964d2a74e8aa51551f0acd5521fe75))

## [1.30.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.29.2...v1.30.0) (2026-09-15)


### Features

* add weekly release merge workflow ([f7e5be5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f7e5be58d8984946c04a2f6e0ca5436a8fa607bd))

## [1.29.2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.29.1...v1.29.2) (2026-09-15)


### Bug Fixes

* improve dependencies compatibility ([99e7361](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/99e7361ed4d107c0c14f20286b0b056a24ad6b00))


### Maintenance

* **deps-dev:** bump @types/node from 26.1.1 to 26.1.2 ([#182](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/182)) ([56354ea](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/56354ea764ae5de19e96868023bb3f648b3caa70))
* **deps-dev:** bump @types/node from 26.1.2 to 26.2.0 ([#191](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/191)) ([1fee70a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1fee70a89f65890caf3e1837daff684a13fc20e0))
* **deps-dev:** bump @types/node from 26.2.0 to 26.4.0 ([#193](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/193)) ([afbdf81](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/afbdf81cb6031f8d5e0d76d8422374ef293fdea4))
* **deps-dev:** bump @types/node from 26.4.0 to 26.4.1 ([#202](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/202)) ([d0a7047](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d0a7047104e17a1d8d55c77ef4b0592e73d7952a))
* **deps-dev:** bump @types/node from 26.4.1 to 26.5.1 ([#205](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/205)) ([bdc15f6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/bdc15f6596d1c86e641ee2fd168c9f5b4825fe5c))
* **deps-dev:** bump @types/vscode from 1.125.0 to 1.134.0 ([#192](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/192)) ([4ea988f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/4ea988fea2e2bc3574c63ec138bcf12007e26253))
* **deps-dev:** bump @types/vscode from 1.134.0 to 1.136.0 ([#199](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/199)) ([8ee9241](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8ee9241dc1032e89d7b2fa9d64405052788675a2))
* **deps-dev:** bump @types/vscode from 1.136.0 to 1.137.0 ([#207](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/207)) ([cc4e4d7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cc4e4d7393aa1ac7e3f3e133d8021da82463bf4e))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#178](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/178)) ([6c69932](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6c69932666c32d0ea4ad85887d26d1b34e131181))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#185](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/185)) ([db5e44f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/db5e44fb9c95348b834eaf3a6e6b3cc6918b73eb))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#190](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/190)) ([7a7adbd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7a7adbd9482fe38b6e3a8a69d164016377470394))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#194](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/194)) ([4d0d40e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/4d0d40e728143c31aa7505b612d22278787931eb))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#198](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/198)) ([b426ede](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b426edeaf5cfbddd059b3fee01e93d4fa107e611))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#209](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/209)) ([ebbae7d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ebbae7d09877cac19aa09050b07ab64ecb329ae5))
* **deps-dev:** bump @typescript-eslint/parser from 8.64.0 to 8.65.0 ([#175](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/175)) ([5047282](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/50472820551d6d2e72fda43cf9b1c085ef4dae1c))
* **deps-dev:** bump @typescript-eslint/parser from 8.66.0 to 8.67.0 ([#188](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/188)) ([ff679e4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ff679e4b94840a81c73d177a5f1dff2f6f8afbef))
* **deps-dev:** bump @typescript-eslint/parser from 8.68.0 to 8.69.0 ([#200](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/200)) ([8e00b49](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8e00b493e578ef8005d59cf0a9da27f642fe87b5))
* **deps-dev:** bump @typescript-eslint/parser from 8.69.0 to 8.70.0 ([#206](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/206)) ([4fe75e2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/4fe75e25f93d3aae82d38bffc8f8650de62c67c0))
* **deps-dev:** bump @vscode/test-electron from 3.0.0 to 3.1.0 ([#176](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/176)) ([8e5041a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8e5041a8ab27ce12380fb9746082f99050dba96c))
* **deps-dev:** bump eslint from 10.7.0 to 10.8.0 ([#179](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/179)) ([1e33017](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1e330176d254b64514ab4833c78cfafb98f3a325))
* **deps-dev:** bump eslint from 10.8.0 to 10.8.1 ([#189](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/189)) ([33afe46](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/33afe46db0849342a2c9e85e32aa6dd9bf909f14))
* **deps-dev:** bump eslint from 10.8.1 to 10.9.1 ([#195](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/195)) ([92c1d0b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/92c1d0b820391aa6a91ed95d46a618c4e6d5bf45))
* **deps-dev:** bump eslint from 10.9.1 to 10.10.0 ([#208](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/208)) ([8d80983](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8d809834d11156b7d4319d85f7108c9ea641fab6))
* **deps-dev:** bump fast-uri ([#174](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/174)) ([33688c4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/33688c453d500c45171690261153e9266030ac04))
* **deps-dev:** bump fast-uri ([#184](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/184)) ([fb7b9a8](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/fb7b9a88fb2e4eb227d633a17eb072402fc86a9b))
* **deps-dev:** bump the npm_and_yarn group across 1 directory with 2 updates ([#204](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/204)) ([b382825](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b382825516bc8990851509ef353e6547d17d1586))
* **deps-dev:** bump typescript from 6.0.3 to 7.0.2 ([#180](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/180)) ([a26ed3c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a26ed3c8ea23c3a5247aaf54e3cb03c5c7044939))
* **deps-dev:** bump webpack from 5.108.4 to 5.109.0 ([#177](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/177)) ([5c3eed5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5c3eed5eb251a8a30289e75735d633e2ff691b30))
* **deps-dev:** bump webpack from 5.109.0 to 5.109.2 ([#183](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/183)) ([6f67c89](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6f67c89d463f44ca95f7a474e6e8c3eb30e05d92))
* **deps-dev:** bump webpack from 5.109.2 to 5.110.1 ([#196](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/196)) ([f21d273](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f21d2731a3d47cdf9ceac0c2e9bb497cd8dc0aa8))
* **deps-dev:** bump webpack from 5.110.1 to 5.110.3 ([#201](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/201)) ([f59ce75](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f59ce755b68f74b68de474d49a3485eeb60118ff))
* **deps-dev:** bump webpack-cli from 7.2.1 to 7.2.2 ([#181](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/181)) ([e5a87be](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e5a87bed1845f95d8a9d02c1a950275b86e6d9a0))
* **deps-dev:** bump webpack-cli from 7.2.2 to 7.2.3 ([#203](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/203)) ([2aad174](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2aad17463c3eee546cdbe82c1cf38241f87ff1bb))
* **deps:** bump js-yaml in the npm_and_yarn group across 1 directory ([#187](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/187)) ([1d0b24a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1d0b24a70bfa225f62919b016b8556ca528addaf))
* **deps:** bump js-yaml in the npm_and_yarn group across 1 directory ([#210](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/210)) ([04a8f84](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/04a8f84d671714730d2094c678783a32cf55a2f4))
* make maintenance section visible in release-please config ([92b8a89](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/92b8a89438d054fb44b762c214d09a65018dc965))

## [1.29.1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.29.0...v1.29.1) (2026-07-21)


### Bug Fixes

* **deps:** regenerate package-lock.json for TypeScript 6.0.3 compatibility ([8b27327](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8b273277b3ceb3cd1eecf56b2df2088e19cf991c))

## [1.29.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.9...v1.29.0) (2026-07-21)


### Features

* add custom alert patterns for log file notifications ([87b61c5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/87b61c555424445b1314929be4cf9ed3900cb348))
* refactor helper and Log-File utilities for better performance and codebase ([#172](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/172)) ([2d9c3f0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2d9c3f02499e9e348c0f52503372241c35623eea))


### Maintenance

* **deps-dev:** bump @types/node from 26.0.1 to 26.1.0 ([#161](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/161)) ([41f87dd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/41f87dd2a810a56afee4a76edbe4ce3bc4421197))
* **deps-dev:** bump @types/node from 26.1.0 to 26.1.1 ([#165](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/165)) ([5f5ac40](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5f5ac40a710f92ea83bac6ebd044373138965600))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#160](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/160)) ([333c24e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/333c24e41f56ec38c865459845624779c0746191))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#167](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/167)) ([5143fe9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5143fe975f999a6fdda50537584a246a9a5c6e28))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#171](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/171)) ([7f6868b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7f6868b3bfc60182feda817389a84a90d7330667))
* **deps-dev:** bump @typescript-eslint/parser from 8.62.0 to 8.62.1 ([#159](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/159)) ([be2820d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/be2820d7070fa27d0ef672f586c4374e3fda953b))
* **deps-dev:** bump @typescript-eslint/parser from 8.62.1 to 8.63.0 ([#166](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/166)) ([f7c3ac3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f7c3ac39eb63c5ebd1c7aeccef91bf5aed042cea))
* **deps-dev:** bump @typescript-eslint/parser from 8.63.0 to 8.64.0 ([#170](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/170)) ([f32ce0f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f32ce0f8983b141343f5347313f4decfa4693a40))
* **deps-dev:** bump eslint from 10.6.0 to 10.7.0 ([#168](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/168)) ([da6f6ef](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/da6f6ef2887a4ce989fbf8db81f65200aaf5f37d))
* **deps-dev:** bump typescript from 6.0.3 to 7.0.2 ([#164](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/164)) ([d166912](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d166912f39eab61a27697b02a266336a53b52beb))
* **deps-dev:** bump webpack from 5.108.1 to 5.108.4 ([#163](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/163)) ([7f5df7f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7f5df7fc4a5923948816f4f32036bac4b82a7b9a))
* **deps-dev:** bump webpack-cli from 7.1.0 to 7.2.1 ([#162](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/162)) ([a76377c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a76377c7213ee334b46e21af3acd91deb040e4b3))

## [1.28.9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.8...v1.28.9) (2026-07-04)


### Maintenance

* update vscode engine version to ^1.125.0 ([269014b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/269014b7cfb6f244973921ed6a520d9e43919691))

## [1.28.8](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.7...v1.28.8) (2026-06-30)


### Bug Fixes

* conditions and debug states ([#155](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/155)) ([47f32dd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/47f32dd6ff5f6ed6dd2bf70f7b7d5c0e34f92fe5))


### Maintenance

* **deps-dev:** bump @types/node from 25.9.3 to 26.0.0 ([#144](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/144)) ([5087762](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5087762633762c2f7dc55bb8a314403107bdd2f4))
* **deps-dev:** bump @types/node from 26.0.0 to 26.0.1 ([#154](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/154)) ([cc67009](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cc670091b182c57669493259552dc987208458ab))
* **deps-dev:** bump @types/vscode from 1.120.0 to 1.125.0 ([#143](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/143)) ([8fcda68](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8fcda688f36fb3342b9b2ad53d91c65b3b4af2c7))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#146](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/146)) ([c800961](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c8009612d998c812c8f756bfaa5ba36e19108648))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#151](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/151)) ([b9d0946](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b9d094601569965c6421e851acd5ace08dfb9b79))
* **deps-dev:** bump @typescript-eslint/parser from 8.61.0 to 8.61.1 ([#145](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/145)) ([daa12ce](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/daa12ce3cde66ef886d6ae88eddeaffcab3d4675))
* **deps-dev:** bump @typescript-eslint/parser from 8.61.1 to 8.62.0 ([#150](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/150)) ([a6cfc6f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a6cfc6f788d8cee6cb4febb505afb5ed8e1c6159))
* **deps-dev:** bump @vscode/test-cli from 0.0.12 to 0.0.15 ([#153](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/153)) ([335761f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/335761fee631e2240a6a662db4decd989f16f457))
* **deps-dev:** bump @vscode/test-electron from 2.5.2 to 3.0.0 ([#140](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/140)) ([af925e2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/af925e26cc33fe3e64e00f8821e862a3fb714239))
* **deps-dev:** bump eslint from 10.4.1 to 10.5.0 ([#141](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/141)) ([fd74507](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/fd745079f2c74f35c75aac8925c1f5315077e25d))
* **deps-dev:** bump eslint from 10.5.0 to 10.6.0 ([#152](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/152)) ([b370ce9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b370ce9c82d661b78fc9f2c412e0d34f709ba5f0))
* **deps-dev:** bump ts-loader from 9.6.0 to 9.6.2 ([#147](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/147)) ([53fcbbe](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/53fcbbeeff0a29248d51fbba03546bc957fd569d))
* **deps-dev:** bump webpack from 5.107.2 to 5.108.1 ([#149](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/149)) ([edb096f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/edb096f8525c7dc060e6a24ab1713f7da8375067))
* **deps-dev:** bump webpack-cli from 7.0.3 to 7.1.0 ([#148](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/148)) ([544ca64](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/544ca64d352aab59a511bf344437b11c08e76590))

## [1.28.7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.6...v1.28.7) (2026-06-11)


### Bug Fixes

* update maintainability and performance guidelines in copilot instructions ([c5df115](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c5df115b99e8d8e84097d1dbc6a5143f69658226))


### Code Refactoring

* remove asynchronous log and report item retrieval functions for simplification ([bf5a3dd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/bf5a3dd8da473feed1d252b0d811b04bd82846d6))
* remove unused methods and clean up refresh logic in LogViewerProvider ([aa613f9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/aa613f93530e95900c505e3f9aa303d0d1415d01))
* simplify command registration in extension activation ([a8fcaee](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a8fcaeec89e30b810f68cd8c76ac85438c7f0eed))

## [1.28.6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.5...v1.28.6) (2026-06-08)


### Bug Fixes

* update commit message prefix for npm dependency updates ([b1ff429](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b1ff4291da2df41822f90b611292e28e49b4f6c4))


### Maintenance

* **deps-dev:** bump @types/node from 25.9.1 to 25.9.2 ([#137](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/137)) ([56a5ef0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/56a5ef0f5d68b82e2ba0286b649ea374cbfdbb54))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#133](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/133)) ([d7e8563](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d7e85632d3ea3f856c6a548ca3b8a8da727a65f9))
* **deps-dev:** bump eslint from 10.4.0 to 10.4.1 ([#132](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/132)) ([358aa9e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/358aa9ef74c62a5ebe7a0d50769613d831a01ec0))
* **deps-dev:** bump ts-loader from 9.5.7 to 9.6.0 ([#135](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/135)) ([efc1b08](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/efc1b082e5766ce03293bb3835b165dd091f04cd))
* **deps-dev:** bump webpack from 5.107.1 to 5.107.2 ([#131](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/131)) ([0bb764b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/0bb764b48c7772a0e1be45110f5a0a0fe982492d))
* **deps-dev:** bump webpack-cli from 7.0.2 to 7.0.3 ([#134](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/134)) ([9a782ce](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9a782ce626be209abdf319e60664aabe52d07a47))
* update commit message prefix for npm dependency updates ([6b88305](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6b883056a0e3c35e498fa3b4ece1b062082b33d4))

## [1.28.5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.4...v1.28.5) (2026-05-26)


### Bug Fixes

* **release:** align @types/vscode with VS Code engine to unblock publish ([#129](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/129)) ([2499aec](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2499aecae0cbed422e3351f0daa33bd42b4f0386))

## [1.28.4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.3...v1.28.4) (2026-05-26)


### Bug Fixes

* **release-please:** update root component config so chore-only changes keep release branch/PR in sync ([#126](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/126)) ([eb0c78d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/eb0c78df1b4256e39918075489088713d3212b80))


### Maintenance

* **deps-dev:** bump @types/node from 25.6.0 to 25.6.2 ([#116](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/116)) ([734f4db](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/734f4db440be858a788767d07e06e226e591c750))
* **deps-dev:** bump @types/node from 25.6.2 to 25.9.0 ([#120](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/120)) ([6fe6073](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6fe6073d3049c2e704eb2989ae9e4d9b2c60c54d))
* **deps-dev:** bump @types/node from 25.9.0 to 25.9.1 ([#123](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/123)) ([d9542d8](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d9542d84b2e3a652b970b08a31b5612e47f11198))
* **deps-dev:** bump @types/vscode from 1.116.0 to 1.118.0 ([#111](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/111)) ([a2953ad](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a2953ad805f66875bb9b00a68f8887579bc26c84))
* **deps-dev:** bump @types/vscode from 1.118.0 to 1.120.0 ([#117](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/117)) ([21a3e41](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/21a3e41b2aa4bcf0971d1e1e906ebe9e23697ba2))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#107](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/107)) ([b121f7e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b121f7ea98522c1edae0b215e89496612a571ecb))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#110](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/110)) ([b4fcd1a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b4fcd1ad7d79c8fdf7c222ba023124bc29f9687b))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#115](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/115)) ([9600be4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9600be459b30b3c6852bf51158c0b9342f323e90))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#118](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/118)) ([efc96f2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/efc96f2f3f3d1758cb13cb1a2ab68a08dbfb51eb))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#125](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/125)) ([a4e69d3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a4e69d3372a3d96f9a65895172090d74018e5438))
* **deps-dev:** bump @typescript-eslint/parser from 8.59.0 to 8.59.1 ([#109](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/109)) ([a602696](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a60269687693982253fd264d2068dbb36d06afd5))
* **deps-dev:** bump @typescript-eslint/parser from 8.59.1 to 8.59.2 ([#114](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/114)) ([eb26cf2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/eb26cf299bd537ec12d03af9229df0fa16baf5c8))
* **deps-dev:** bump @typescript-eslint/parser from 8.59.2 to 8.59.3 ([#119](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/119)) ([5a57d66](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5a57d669ea85f9224276cc714ef91cb221ba7dda))
* **deps-dev:** bump @typescript-eslint/parser from 8.59.3 to 8.59.4 ([#124](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/124)) ([044ad2a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/044ad2a01e0df41ac0602d5ec7f981a4c730d7b8))
* **deps-dev:** bump eslint from 10.2.1 to 10.3.0 ([#112](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/112)) ([5fe4e30](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5fe4e3016b4fe056dead4c969ce0660a7b79442b))
* **deps-dev:** bump eslint from 10.3.0 to 10.4.0 ([#121](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/121)) ([499ce24](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/499ce24847a02eb2d70b15fe80c8ddff52f0c6da))
* **deps-dev:** bump fast-uri ([#113](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/113)) ([bbfd0ab](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/bbfd0ab2358218d60104f649c1fd5e3d5f78548e))
* **deps-dev:** bump webpack from 5.106.2 to 5.107.1 ([#122](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/122)) ([af16d2c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/af16d2ce4a7dbad80be9b52560bc848e08a5c50a))
* **release:** use short tag format v{version} instead of component prefix ([517a0b7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/517a0b771df4a161bbf6f39463495a41f7a2a204))

## [1.28.3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.2...v1.28.3) (2026-04-18)


### Bug Fixes

* handle undefined currentVersion in update notification ([9a11a2a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9a11a2a7dc9f4726821f7c289ba8f7016910d45a))

## [1.28.2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.1...v1.28.2) (2026-04-14)


### Bug Fixes

* bump engines.vscode to ^1.115.0 to match @types/vscode ([#99](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/99)) ([1d30e68](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1d30e683449de9081b3868c737a08c5cb2c07e2a))

## [1.28.1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/v1.28.0...v1.28.1) (2026-04-14)


### Bug Fixes

* add missing types for node and mocha in tsconfig ([42f8b0c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/42f8b0c6ef62d153b2cdce9400f7485e7689138f))
* add security for prompt Injection ([d91c567](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d91c567cde069e974335df74157360a3bd0cfbf2))
* handle missing GitHub Copilot Chat installation error ([0376883](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/0376883bbcf342003351921c454fb39149a5d6e8))
* improve file path extraction ([5ae8ebb](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5ae8ebbe5e9693fcb893e08627a1c32bda825461))
* remove package name from release configuration ([a152c9b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a152c9bd0838e8934f282c13718f887943fab4f3))
* set package name to 'Release' in release configuration ([aee39dd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/aee39ddfd480e10175baebb99817d7a8ba7bff8c))


### Documentation

* update description for Magento Log Viewer extension ([d5e4c99](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d5e4c9978f08da6eee6f33123f40a77b99186e13))


### Maintenance

* **deps-dev:** bump @types/node from 25.5.0 to 25.5.2 ([#85](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/85)) ([fd79dc5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/fd79dc521c87c46fc44ba85305d0ffbb5540cec5))
* **deps-dev:** bump @types/node from 25.5.2 to 25.6.0 ([#94](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/94)) ([dbfb1b0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/dbfb1b0b9447cea232da4d92cbf2cdac2abadebf))
* **deps-dev:** bump @types/vscode from 1.110.0 to 1.115.0 ([#91](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/91)) ([25c671d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/25c671d1f113f46bd2bb2d0361ade4d5b2981788))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#83](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/83)) ([753da1c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/753da1ca0ca2196807a899ead88dec821608221a))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#89](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/89)) ([aabc966](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/aabc966adf8f512674f669883ae1854117e970c1))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#90](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/90)) ([02f8338](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/02f8338c3ea788ae3725bd71acdbd15ffece01b4))
* **deps-dev:** bump @typescript-eslint/parser from 8.57.1 to 8.57.2 ([#82](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/82)) ([8091649](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8091649f3ea8a4a2cafe8d606ebdca508dcba188))
* **deps-dev:** bump @typescript-eslint/parser from 8.57.2 to 8.58.0 ([#88](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/88)) ([4b56930](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/4b56930ff6656ea3c155ef4fd43227c1af2aa0de))
* **deps-dev:** bump eslint from 10.0.3 to 10.1.0 ([#80](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/80)) ([091216c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/091216cb2b5ef77ec9c8f48cf1e0f0b9e38944e8))
* **deps-dev:** bump eslint from 10.1.0 to 10.2.0 ([#87](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/87)) ([cf3dd87](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cf3dd872ff8cf1e1947ebbe7f89944bbcbef920f))
* **deps-dev:** bump ts-loader from 9.5.4 to 9.5.7 ([#86](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/86)) ([ece120a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ece120a7ce5e6549a2713d836d770ecbfc48d3bc))
* **deps-dev:** bump typescript from 5.9.3 to 6.0.2 ([#84](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/84)) ([cb2249f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cb2249fa3788dc968e6ba0ac6dc6b7baed53100b))
* **deps-dev:** bump webpack from 5.105.4 to 5.106.1 ([#92](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/92)) ([249b294](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/249b29496c620684df143c6a7e50345773d92a9f))
* **deps:** bump the npm_and_yarn group across 1 directory with 1 update ([#81](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/81)) ([c0a1506](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c0a150677072136cabed3bfbf1dd91a2c95a059b))
* **deps:** update dependencies to latest versions in package-lock.json ([1fb3627](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1fb3627d192e32f754cb534cf438604638bf11fd))
* update release configuration for package name and header ([9cc7bde](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9cc7bdead97213492c80739617eaad94226e8b85))

## [1.28.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.27.2...magento-log-viewer-v1.28.0) (2026-03-19)


### Features

* update and fix dependencies ([1a7a95c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1a7a95c93d74338f89a26c09bbe59f6bb15b5833))


### Code Refactoring

* simplify update notification handling and improve code structure ([c6cafd7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c6cafd7740068ee95497298178f505cb6d663ca1))


### Maintenance

* **deps-dev:** bump @types/node from 25.3.5 to 25.5.0 ([#74](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/74)) ([e58c99d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e58c99d4eb8eef4cbd801b5e067e8962c7ccca10))
* **deps-dev:** bump @types/vscode from 1.109.0 to 1.110.0 ([#77](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/77)) ([c3d9add](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c3d9add5ef62f6c7061933c9baa2821f237e67e1))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#76](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/76)) ([7e1685e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7e1685e9902351dafc13a876b43c1c254b8559a9))
* **deps-dev:** bump @typescript-eslint/parser from 8.56.1 to 8.57.0 ([#75](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/75)) ([82654e2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/82654e2b7bd00d07b4a994553a0271a31d10fa0e))
* **deps-dev:** bump webpack-cli from 6.0.1 to 7.0.0 ([#78](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/78)) ([b88e77a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b88e77ae7cd841663c05b6a08c6bdc1acd9bdd35))

## [1.27.2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.27.1...magento-log-viewer-v1.27.2) (2026-03-10)


### Bug Fixes

* resolve TypeScript compilation failure caused by eslint-scope type conflict ([#72](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/72)) ([4bfd399](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/4bfd399919e48a2f2bd795d782e1265255b2907e))

## [1.27.1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.27.0...magento-log-viewer-v1.27.1) (2026-03-10)


### Bug Fixes

* update node dependencies ([54a2f1c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/54a2f1cfa3a97a0d6e8cf6ea9ddedb364659505b))


### Maintenance

* **deps-dev:** bump @types/node from 25.2.3 to 25.3.0 ([#60](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/60)) ([53aec50](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/53aec50038ee675825bb6cdfcd266a47066d6ea1))
* **deps-dev:** bump @types/node from 25.3.0 to 25.3.3 ([#64](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/64)) ([310d8d0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/310d8d0650b5d2023b1066dcdb3e1dc34ce43367))
* **deps-dev:** bump @types/node from 25.3.3 to 25.3.5 ([#68](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/68)) ([ef8a31d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ef8a31d19fb1eabd3717cc75f5acfd74d2ad97cf))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#57](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/57)) ([60cc952](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/60cc95299de773ce494b7ef760c72ef26812b736))
* **deps-dev:** bump @typescript-eslint/eslint-plugin ([#66](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/66)) ([2e0b93a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2e0b93a48537a80acf7ce102147c3d1a21b6b437))
* **deps-dev:** bump @typescript-eslint/parser from 8.56.0 to 8.56.1 ([#65](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/65)) ([882ba09](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/882ba09ac1dc2429a86e5834e4f504fa0d226bef))
* **deps-dev:** bump @vscode/test-cli from 0.0.11 to 0.0.12 ([#54](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/54)) ([3256f3c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3256f3c6329cb0efeaa509b82a388f70a8531fa9))
* **deps-dev:** bump eslint from 10.0.0 to 10.0.1 ([#58](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/58)) ([15982cc](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/15982cc09c8e6aebc9606be56886ae077a71117b))
* **deps-dev:** bump eslint from 10.0.1 to 10.0.2 ([#63](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/63)) ([d82aba5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d82aba52465f43532fa3fcf89b41d470cf177b21))
* **deps-dev:** bump eslint from 10.0.2 to 10.0.3 ([#69](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/69)) ([1a9e70d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1a9e70de13e3f8c1b8b31959cc333f48a0fbedf3))
* **deps-dev:** bump eslint from 9.39.2 to 10.0.0 ([#55](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/55)) ([1ca649b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1ca649b01febc3bd4279adac286170130adff1bc))
* **deps-dev:** bump minimatch ([#61](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/61)) ([8d09296](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8d092967874189d066fe75590bbebe3ccc645911))
* **deps-dev:** bump webpack from 5.105.1 to 5.105.2 ([#56](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/56)) ([bd7f194](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/bd7f1947aeb6139574362256719b784160c1d20d))
* **deps-dev:** bump webpack from 5.105.2 to 5.105.3 ([#62](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/62)) ([a74e099](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a74e099fc8328c2465f5038cd339951c47449c98))
* **deps-dev:** bump webpack from 5.105.3 to 5.105.4 ([#67](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/67)) ([c4fc636](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c4fc6365c46e128f9edce5ba1e9f97812d775d23))

## [1.27.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.26.0...magento-log-viewer-v1.27.0) (2026-02-11)


### Features

* rename AI command and add configuration for AI features ([5e23330](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5e2333060eed219a38429310457ce6e8269ddd68))

## [1.26.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.25.4...magento-log-viewer-v1.26.0) (2026-02-11)


### Features

* add AI error explanation feature ([913f420](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/913f42023c31d579827b083a9610edb5bf8ae509))


### Bug Fixes

* correct error message in showUpdateNotification function ([f6295d9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f6295d966098031ad8c220fa33c9f2a4a2860181))


### Documentation

* update architecture overview and major features in instructions ([46db5dd](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/46db5ddd11724d89a3cc7ba330b70d6369139d04))


### Code Refactoring

* restructure LogViewerProvider to extend BaseLogProvider ([ab4a655](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ab4a65573debc530feac4431a2b8d4c45fc4acda))


### Maintenance

* add 'Maintainance' section to changelog configuration ([3e441e5](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3e441e5f514a30e3f0e3c66b7ac2229565ad45bc))
* update changelog sections in release configuration ([89cd935](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/89cd9358daa467af7293e0af1eb41beef208fd26))
* update dependencies to latest versions in package-lock.json ([c2913a2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c2913a2aa1fb8d22806e7491c5a7ee3755cabdfd))
* update pull request header and footer in release config ([8c49e94](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8c49e943184681830ebc8db75012e45c33d6d913))

## [1.25.4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.25.3...magento-log-viewer-v1.25.4) (2026-02-09)


### Bug Fixes

* update regex to handle optional channel prefix in log messages ([cc1f96b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/cc1f96b94e2055f1e1ffb17a57beb6b05a07d6fc))

## [1.25.3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.25.2...magento-log-viewer-v1.25.3) (2026-02-09)


### Bug Fixes

* update auto-merge action for Dependabot PRs ([3b40533](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3b4053385be3b3e309922c32bd2e7dbefadb5911))

## [1.25.2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.25.1...magento-log-viewer-v1.25.2) (2026-01-27)


### Bug Fixes

* automatic clean-up ([#44](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/44)) ([c0ad513](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c0ad513131af7949fd07d457a4656bf0020614bb))
* merge action for Dependabot PRs ([37fdcec](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/37fdcecf0b59607e9a5fc3af9f9b96eeb3584634))

## [1.25.1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.25.0...magento-log-viewer-v1.25.1) (2026-01-16)


### Bug Fixes

* correct action reference and condition in release workflow ([#33](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/33)) ([0c27174](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/0c27174db71a3c40721617bf6640461e0551c48a))

## [1.25.0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/compare/magento-log-viewer-v1.24.0...magento-log-viewer-v1.25.0) (2026-01-16)


### Features

* add CI workflow for automated testing and update .gitignore ([7b74107](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7b7410729d9e739cb78afe3e0529771b63a6078d))
* add color coding for log levels in log viewer ([919b326](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/919b3266b16e689ded05d97b94c15280a5aa90b2))
* add confirmation popup for deleting all log files and update button visibility based on log file presence ([1fe37f0](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1fe37f04a79bc786a5ac4a165c5b317c00687704))
* add context menu option to delete report files and enhance report viewer functionality ([d107f2e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d107f2ec3311d03ddd1aedf3d4e95da1a3e34a21))
* add functionality to delete report files and update changelog ([ed5ecf8](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ed5ecf8f6d5b0fed3a90d97078c000fbcb30e336))
* add functionality to retrieve report items from directory and handle empty states ([e442c2f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e442c2f145b56be6f398c2a0af55f24829abc71f))
* add grouping by topics for log entries and update version to 1.15.0 ([d13d14c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d13d14cc71c909688df4d0540d06a91378dbccf5))
* add option to group log entries by message content in workspace configuration ([b6ec6a6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b6ec6a6812fe620b709eb513c64efbb31a3b7ac9))
* add report title parsing for log files in LogViewer ([1a01324](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1a01324ac0c1a0911371de83e38de88eaa99d2fb))
* add support for refreshing report files and update badge count in LogViewer ([a679e0c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a679e0c2444a443ab7d4ed7a7da9c1688bc15ac8))
* add timestamp formatting for log entries ([276c087](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/276c0871e8fad44a742e3922b32b3a2198c6527d))
* add Trunk support for improved code quality and update version to 1.6.1 ([7c64d91](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7c64d916523a6097ca33c7ac8f06b3e12c6194cc))
* add update notification for extension version ([3bfd133](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3bfd13319a094800863f587bf8a5052e1b5f79ac))
* add vsce configuration to exclude .trunk/tools directory ([51ef226](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/51ef2265810cac9b3dc42f6598aa02407f9ed264))
* **cleanup:** automatische & periodische Log‑Aufräumfunktion, Einstellungen, Befehle & Tests ✨ ([f39b79c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f39b79c0c27cbd2daf711dd70af40c68497a1c64))
* **config:** Auswahl des Magento‑Root, relative Pfade & Standard auf Workspace‑Root ✨ ([ff5f1c4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ff5f1c41a0e25fdf2dc2478c14368cefd03b4891))
* enhance copilot instructions with performance guidelines and best practices ([e0f7ea9](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e0f7ea99e5033f498ff884c2f2427a41ad51360d))
* enhance log entry counting and add theme grouping tests ([1ada561](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/1ada5619d1aad2f8f1914ac3aca065a0816f4ee4))
* enhance LogItem with dynamic icon assignment based on report content ([5eeb977](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5eeb97785f832521f9c29f0f2d3ff31cf7009729))
* implement advanced search functionality with regex support and UI enhancements 🔍 ([805a202](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/805a2021ede64e016f41128322fb451055078da7))
* implement recursive file retrieval for report files in LogViewer ([c8d54f8](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c8d54f896d8905532d6b34b5fd9f6bb5d52d9d4a))
* implement regex caching for improved search performance ([529c5ab](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/529c5ab9387b9d1c98dfd6eec39bc96760cc7aed))
* improve caching mechanism and add comprehensive test suite 🐛 ([3592048](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3592048f51c7089a2f55c324a1fcbd51891f0a12))
* refactor log item retrieval and report title parsing into helper functions ([65f55fc](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/65f55fc78ee5cd9b8ee1c47da79fd7aa44d0e66c))
* refactor log viewer extension for improved readability and performance ([030f994](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/030f9942de7f98f1fae131deecf82ed109224973))
* refactor Magento project selection and improve button visibility logic ([5797da1](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5797da1c6fd6fb239fcd53d806a6fb868d7eb85e))
* remove obsolete Trunk configuration files and markdownlint settings ([65720ce](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/65720ce7ae8cbe951e72885d512cccb53750f220))
* rename CI workflow to VS Code Extension Tests ([e11b780](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/e11b7805f2acff3651791f0f51d8155ebcafbbe4))
* **report:** add search and clear functionality for report files ([3155afa](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3155afa04ed7241064356459552631cf3b28fac3))
* sort log entries and message groups alphabetically in LogViewer ([590b386](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/590b3869ee981b6d13bc03c5641785f31a390470))
* update CHANGELOG for version 1.6.0, improve report file titles, and enhance badge counter ([7d32b6f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7d32b6f1d455c042e1bc6c365edc2af7a0b26ec3))
* update changelog for version 1.7.0 and add tests for extension features ([a273e47](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/a273e47f94d12f1dfe32b84931cb42cb337dfe91))
* update changelog for version 1.7.0 and enhance extension tests ([395076a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/395076a785c770ed261e3f480256083dc6517ccc))
* update copilot instructions with new features and caching enhancements ([7c4a301](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7c4a301e6d4d0f04fbc357c86de660d67ff665a3))
* update markdownlint configuration and format enum values in package.json ([b819ebf](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b819ebf78bfdb608182e9aaeb5f6b747b60253b3))
* update Node.js version to 18.x and add workflow_dispatch trigger ([7758280](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7758280207427efbbe44e77016e0fe300ebd010e))
* update README to reflect confirmation popup for log clearing and bump version to 1.4.0 ([424e745](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/424e7451eba1ef2894c8c8f13d24130242336ef0))
* update type for tree view in updateBadge function for better type safety ([42d4286](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/42d4286d6fd2a141a0bdb2f03036d557da9c1996))
* update version to 1.20.0 and enhance UI with new maintenance features ([81d2d7b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/81d2d7bb15c96916cde1d78528ba25d18e5b4283))
* update version to 1.22.0 and enhance settings organization with improved user experience ([f3e78c7](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f3e78c77abbf3a3c92c073b1923be3304a3c4916))
* update version to 1.23.1 and enhance changelog with security fixes and log regex improvements ([#21](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/issues/21)) ([c106f11](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c106f1195f44f1436677687de4926ebbf79660be))


### Bug Fixes

* add entry for version 1.10.2 in changelog ([5d01e7a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5d01e7ac0b4eb8b5647e040c7a7623d860cd0fc5))
* add GitHub Actions badge to README.md ([fd5db01](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/fd5db01101f339ee167e2f8304f8e535c4608bff))
* add sleep command and set DISPLAY environment variable for Xvfb in test workflow ([264cdc8](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/264cdc845e5a9844d872996212455e5a2ba59084))
* add support for Node.js 18.x and automated tests for releases in GitHub Actions ([b68262c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b68262cc135823d9769830b12ebd3e9a0c1a2d32))
* add translations and improve log file handling commands ([f4cb6e3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f4cb6e3284d1fd7de1b7e3a7f946fc5b9a08e8d5))
* change disposables variable from let to const ([fd12d94](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/fd12d94c03d08c468b53bb4926f92eecb3299571))
* **changelog:** correct link format for contributor in version 1.19.0 ([d393866](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d3938660c6884e3c52483fed1bf02268a04775eb))
* **changelog:** update version to 1.22.0 and add missing test updates ([60d4088](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/60d4088dc742778a698a039e1260c7ecd33f48ef))
* **config:** Revert magentoRoot update ↩️ ([970057f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/970057f87057d9963e1c6554438abf55ef2771ed))
* disable strict TypeScript rule for no-explicit-any ([2b46cf4](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2b46cf4c25a32a549db07978d2f29bbf708ab8eb))
* disable strict TypeScript rules for no-explicit-any and no-unsafe-member-access ([5da2f5a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5da2f5aa4cb1fb860b6c2d08e1344ae5d5c7559c))
* enforce stricter TypeScript rules for safer code practices ([5718bd6](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/5718bd606440a891c8c1c9349e26790862ada318))
* enhance badge update logic with throttling and debouncing; optimize file counting and JSON report parsing ([31a5686](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/31a5686b7504f2da82648bf6c3fa1bb96d40df31))
* ensure vscode and window are defined before accessing lineNumber ([3bb377e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/3bb377ebaf978c912b1f1d33bdb6c8b2e47e2fd0))
* ensure vscode and window are defined with explicit type checks before accessing lineNumber ([6d01c8f](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6d01c8f2ed01cd51bdaea1743de75ecd77d92b74))
* improve error logging for information and error message display ([ee9a767](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ee9a767ae8ec6c32e21059add9185daa71dde8c9))
* improve Magento project configuration handling and dispose logic ([b942e4d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b942e4da9ec4423fa613621790a1eab5fdfe92ff))
* improve type safety in report handling functions ([40bfb94](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/40bfb9446c421ebb3e31d7959a9a1e09f25a114e))
* remove trailing commas in tsconfig.json for consistency ([8d9f56c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/8d9f56c812ec9f4ce843583454e3b41b8ef9fdb2))
* remove unused parameter from getLogItems method ([2154095](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/21540952ed71d6a549fc96ed9fe0be1a5a58bfe7))
* reorder sections in changelog for clarity ([57256c3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/57256c373e04ba59dd9807bbab4faacfd448d0d8))
* resolve issue with Reload button not displaying results and update version to 1.5.1 ([01ab3a3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/01ab3a3b9b3746282a167138590445ed204ac54d))
* **stream:** Buffer‑Chunks beim Stream‑Lesen großer Dateien korrekt behandeln 🐛 ([83df85b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/83df85b8900175b198bb3c5b835a1f92811cc566))
* update changelog for version 1.10.2 and correct README typos ([b43108b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/b43108b255d93150979aad49602051de0dac8b51))
* update changelog for version 1.10.2 and improve update notification logic ([91a64bc](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/91a64bc4f1f6547bc430a66a30c63c6ce6aa47db))
* update configuration keys for Magento project selection ([7b42f6e](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/7b42f6ef755b0aa60da83c65ae1a068d810cc2e3))
* update GitHub Actions workflow to set up Xvfb for testing ([833774d](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/833774d75f8fccf39cf7d368a798848598d77de6))
* update package version to 1.7.0 ([21bc1bb](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/21bc1bbf467187bf4634d4f28ca76c770ab879fc))
* update release date for version 1.7.1 in CHANGELOG.md ([ac1794b](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/ac1794ba8c48149c14e4fe09786b187d549ff983))
* update status bar item handling and add message for empty report files ([c884416](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/c884416b00647f6f9c013f5d9ea8edbbaab17983))
* update version to 1.7.1 in package.json ([650397c](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/650397c42b4aa12eb16ec3aecf9013b64dbc91f5))
* update version to 1.8.0 in package.json ([819917a](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/819917a4ef507e0938f27f5b5cd1067479f1b6cd))
* update Visual Studio Marketplace badge color in README.md ([d3884df](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/d3884df8a6e8839c51bc94530be4e8a53180a213))
* update Visual Studio Marketplace badge URL in README.md ([f4ed430](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/f4ed430c6942d6d5aa9851a3543c5c9b6a3a2228))
* update VS Code engine version to ^1.78.0 ([2ab71a3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/2ab71a3ba0f4281643c88a65c8a73166952d04f3))
* update VS Code engine version to ^1.95.0 ([6b8d734](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/6b8d7349cc10af1fa1c3c8a01f88cb62bbbc67e9))
* validate log directory and file paths in getLogFiles method ([9c50fc2](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/9c50fc23704799d843f744644f91ed409cca854e))


### Performance Improvements

* auf asynchrone fs‑Operationen umgestellt; Streaming & Batch‑Lesen für große Dateien ⚡️ ([fab3cf3](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/fab3cf31fc410a38154cca1de2bca24c37a780b1))
* dynamische Cache‑Konfiguration, Cache‑Statistiken & Management‑Befehle 📈 ([797f061](https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer/commit/797f061fff9a8022122780ba870920962fbaf0e3))

### [1.24.0] - 2026-01-13

#### 🎉 Major Feature: Real-Time Log Tailing

- **license**: Changed project license to GPL-3.0-or-later
- **feat**: Live monitoring of Magento log files with automatic UI updates
- **feat**: One-click tailing activation via right-click context menu on log files
- **feat**: Intelligent incremental file reading - only new content is parsed (no full file re-reads)
- **feat**: Automatic notification for new ERROR and CRITICAL log entries while tailing
- **feat**: **Auto-scroll to newest entries** - tree view automatically scrolls to show new log entries
- **feat**: Memory-safe implementation with configurable update intervals (100ms to 2s)
- **feat**: Maximum 5 simultaneously tailed files to prevent performance issues
- **feat**: Persistent tailing across VS Code sessions (optional, disabled by default)
- **feat**: File size warnings for files >100MB before starting tailing
- **perf**: Position-tracking system eliminates redundant file reads (massive performance improvement)
- **perf**: Buffering for partial line reads ensures complete log entry parsing
- **ui**: Visual tailing indicator with "Stop All Tailing" button in maintenance menu
- **ui**: Context menu commands: "Start Tailing", "Stop Tailing", "Toggle Tailing"
- **config**: New settings section "Real-Time Log Tailing" with 5 configuration options:
  - `enableRealTimeTailing`: Master enable/disable (default: false)
  - `tailingUpdateInterval`: Update frequency (instant/250ms/500ms/1s/2s, default: 500ms)
  - `tailingAutoScroll`: Auto-scroll to newest entries (default: true)
  - `tailingPersistAcrossSessions`: Remember tailed files after restart (default: false)
  - `tailingShowNotifications`: Show notifications for new error entries (default: true)

#### Developer Experience Improvements

- **feat**: Throttled error notifications (max 1 per minute) with optional disable setting
- **fix**: Context menu shows only relevant commands based on tailing state (Start/Stop/Toggle)
- **perf**: Selective tree refresh and smart resource cleanup on deactivation
- **arch**: New `TailingManager` class with `appendNewEntries()` and `parseIncrementalLines()` methods

---

### [1.23.2] - 2026-01-07

- chore: Updated npm dependencies to latest versions for improved security and compatibility
- ci: Added Dependabot configuration for automated dependency updates (weekly schedule for npm and GitHub Actions)
- ci: Added GitHub Release workflow for automated release creation with changelog extraction
- ci: Configured auto-approve and auto-merge for Dependabot pull requests
- dev: Enhanced project maintenance with automated workflows and dependency management

---

### [1.23.1] - 2025-12-08

- fix: Enhanced log level detection pattern to support both uppercase and lowercase formats (.WARN:, .warn:, .INFO:, .info: etc.)
- fix: WARN entries now properly appear in `*.log` file listing and categorization
- fix: Improved regex pattern matching from `\.(\w+):` to `\.([A-Za-z]+):` for more reliable log parsing
- fix: Resolved issue where certain log level formats were not being recognized during file analysis
- fix: Enhanced badge counting accuracy for all log level variations
- fix: Null safety improvements for status bar item to prevent potential crashes
- refactor: Removed unused functions and improved code
- refactor: Cleaned up method signatures by removing unnecessary parameters
- fix: Updated test interfaces to match current implementation

## Latest Release

### [1.23.0] - 2025-12-04

- perf: Implement regex caching for improved search performance (50-80% less CPU overhead during regex searches)
- perf: Cache compiled regex patterns to eliminate redundant compilation on each search operation
- perf: Add intelligent cache invalidation when search terms or flags change
- feat: Enhanced log entry counting with more accurate badge numbers showing actual log entries instead of line counts
- feat: Add comprehensive theme grouping tests to ensure reliable categorization of log entries
- test: New theme grouping test suite with edge case handling and multi-level validation
- fix: Improve log entry detection and counting accuracy across different log formats
- dev: Memory leak prevention with proper regex cache cleanup in dispose methods

### [1.22.0] - 2024-12-03

- feat: Complete settings reorganization into logical categories for improved user experience
- ui: Settings now organized into 4 categorized sections: Project Setup, Log Viewing, Auto Cleanup, and Performance & Cache
- ui: Added direct folder picker button in settings - click "Browse for Magento Root Folder" to select directory instantly
- config: Enhanced setting descriptions with practical examples and use-case guidance
- config: Added enum descriptions for dropdown options (periodic cleanup intervals, project selection)
- config: Improved default values: workspace folder (./), 50 cached files, 10MB cache size, 6h cleanup interval
- config: Added path validation with user-friendly error messages for Magento root folder
- ux: Streamlined folder selection - direct file picker without intermediate confirmation dialogs

### [1.21.0] - 2024-12-03

- test: updated github workflows

### [1.20.0] - 2024-12-03

- feat: Enhanced UI organization with maintenance submenus and dynamic cleanup indicators
- ui: Added "Maintenance" dropdown menus to organize cleanup, refresh, and settings commands
- ui: Implemented dynamic delete button titles - shows "(auto cleanup enabled)" when automatic cleanup is enabled
- ui: Added feedback messages for all refresh operations and improved button naming clarity
- config: Enhanced context monitoring for real-time UI updates based on cleanup settings
- ux: Consistent menu structures across Log Files and Report Files views for better usability

### [1.19.0] - 2025-12-02

- update: Updated npm dependencies to latest versions for improved security and performance
- feat: Added Feature-Request: Delete all report files #20 - thanks to [Morgy93](https://github.com/Morgy93)

### [1.18.1] - 2025-11-21

- fix: node module dependency vulnerabilities

### [1.18.0] - 2025-10-22

- config: Default Magento root uses workspace root if unset; paths stored relative to workspace
- ux: "Select Root Folder" command for easy Magento root setup; auto folder picker if path missing/invalid
- fix: Log and report files auto-load; improved error handling with direct path selection
  - Files older than configured age are automatically deleted with proper cache invalidation
  - **NEW**: Added periodic cleanup functionality (cron-like scheduling)
    - New setting `magentoLogViewer.enablePeriodicCleanup` to enable periodic cleanup
    - New setting `magentoLogViewer.periodicCleanupInterval` with predefined intervals (5min-24h)
    - Toggle button (sync icon) for quick enable/disable of periodic cleanup
    - Automatic restart of periodic cleanup when configuration changes
    - Proper cleanup disposal on extension deactivation

### [1.17.1] - 2025-10-21

- revert config setting: Set default Magento root from `./` to empty

### [1.17.0] - 2025-10-21

- config: Set default Magento root to `./` (relative to workspace)
- config: Renamed "Is Magento Project" setting to "Enable Magento Log Viewer" (boolean toggle for activation)

### [1.16.0] - 2025-10-20

- perf: Implemented dynamic cache configuration based on available system memory
- perf: Added intelligent cache size management with automatic optimization under memory pressure
- perf: Enhanced cache statistics and monitoring capabilities for better performance insights
- perf: Replaced synchronous file operations with asynchronous alternatives to prevent UI blocking
- perf: Added stream-based reading for large files (>50MB) to improve memory efficiency
- perf: Implemented batch processing for directory reads to prevent system overload
- feat: Added user-configurable cache settings: `cacheMaxFiles`, `cacheMaxFileSize`, `enableCacheStatistics`
- feat: Added "Show Cache Statistics" command for real-time cache monitoring
- feat: Cache now automatically scales from 20-100 files and 1-10MB based on available memory
- feat: Added asynchronous file content reading with automatic fallback to synchronous for compatibility
- fix: Cache management now removes multiple old entries efficiently instead of one-by-one cleanup
- fix: Added automatic cache optimization when system memory usage exceeds 80%
- fix: Improved memory usage estimation and monitoring for cached file contents
- fix: Eliminated redundant `pathExists` function implementations across modules
- fix: Consolidated all path existence checks to use centralized helpers functions
- test: Added comprehensive test coverage for new cache configuration options
- test: Added async file operations test suite with large file handling validation

### [1.15.0] - 2025-10-01

- feat: Added support for an additional grouping level for log entries by title

### [1.14.0] - 2025-07-02

- feat: Added Quick Search/Filter Box functionality for log entries
- feat: Real-time filtering of log entries with case-sensitive and regex support
- feat: Search UI integration with navigation buttons in tree view header
- feat: Active search indicator with clear search capability
- ui: Enhanced log viewer with search term highlighting and status display

### [1.13.0] - 2025-07-02

- perf: Enhanced file system caching with intelligent memory management
- perf: Reduced redundant file reads by ~80% through centralized file content caching
- perf: Improved cache invalidation with file watcher integration for consistency
- perf: Added memory-safe caching with 50-file limit and 5MB max file size
- perf: Optimized badge updates and log parsing performance
- test: Added comprehensive file caching test suite with 8 test cases covering cache behavior, invalidation, and edge cases
- fix: Resolved UI freezing issues during VS Code startup and file indexing phases

### [1.12.0] - 2025-05-30

- feat: Add functionality to delete report files

### [1.11.0] - 2025-05-29

- feat: improved timestamp formatting for log entries
- i18n: add translations added
- test: add log reader test suite with file existence and content validation
- test: add report reader test suite with file existence and content validation
- fix: Pre-compilation of regular expressions for timestamps: Prevents repeated compilation on each call.
- fix: Caching for JSON reports: Avoids redundant reading and parsing of JSON files.
- fix: Optimized line counting with caching: Reduces time spent counting lines in large files and avoids repeated calculations for unchanged files.
- fix: Improved badge updates with throttling and debouncing: Prevents too frequent updates and implements more efficient counting methods.
- fix: improve type safety in report handling functions

### [1.10.2] - 2025-05-28

- update: `readme.md` update
- fix: update notification for better performance
- fix: update configuration keys for Magento project selection to correctly save "Is this a Magento project" response

### [1.10.1] - 2025-03-12

- fix: update notification message

### [1.10.0] - 2025-03-12

- feat: add update notification for new extension version

### [1.9.0] - 2025-03-12

- feat: add color coding for log levels in log viewer
- fix: project configuration handling and cleanup process for a smoother experience when opening or closing Magento projects.

### [1.8.2] - 2025-01-20

- add: conditional display of "Is this a Magento Project?" message only when project or workspace is loaded

### [1.8.1] - 2024-12-26

- add: Sponsor Link
- add: Install-Counter in `Readme.md`

### [1.8.0] - 2024-12-25

- add: collapsed reports added if error titles are identical
- fix: Removed not used "Hello World" command
- update: Change Logo for Marketplace

### [1.7.1] - 2024-12-09

- add: a message when there are no report files.
- add: Support for Node.js 18.x in GitHub Actions
- add: Automated tests for releases using GitHub Workflows
- fix: an issue where the status bar item was being created multiple times.

### [1.7.0] - 2024-12-08

- add: a right click context menu to delete report files
- add: tests to check the extension features automaticly
- update: `README.md` with latest features
- update: Extension Logo
- update: Changelog Dates for 1.6.0 Release Date

### [1.6.0] - 2024-12-07

- add: icons for different report types based on content.
- add: folder names in titles for files in the "api" subdirectory.
- update: report file titles by parsing content for better readability.
- update: refactor code to improve performance
- fix: extend badge counter to include report files
- fix: fixed issue with empty directories being included in the report list.

### [1.5.1] - 2024-12-05

- fix: issue that caused the Reload button to not display any results

### [1.5.0] - 2024-12-04

- add: sort log entries and message groups alphabetically

### [1.4.0] - 2024-11-20

- add: confirmation popup to ask if you really want to delete all files
- fix: "Delete Logfiles" button visibility based on log file presence
- update: Refactored the Extension to improve readability, performance and maintainability

### [1.3.0] - 2024-11-19

- add: Workspace configuration option to group log entries by message content
- add: Video to `README.md`
- add: Setting to group Logfile Messages with counter display "grouped" (e.g., `INFO (128, grouped)`)

### [1.2.2] - 2024-11-19

- fix: code duplication by extracting logic into functions for improved Extension Performance
- fix: trailing comma in `tsconfig.json`

### [1.2.1] - 2024-11-19

- add: Codacy Code Quality Badge to `README.md`
- fix: TypeScript ES2022 issues

### [1.2.0] - 2024-11-17

- add: Comprehensive bug report template
- add: Detailed feature request template
- update: Settings now saved in workspace instead of globally in USER

### [1.1.0] - 2024-11-16

- Improved the user interface of the webview panel.
- add: line number formatting with leading zeros.
- Removed timestamp and dot from log entries in the summary.
- Log levels are now displayed in uppercase format (e.g. ERROR, WARN, DEBUG, INFO, ...)
- Fixed potential security issue with non-literal argument in `fs.existsSync`.
- Fixed potential object injection issue in `groupLogEntries` method.

### [1.0.2] - 2024-10-10

- Repository URL to `https://github.com/OpenForgeProject/vscode-ext-magento-log-viewer`

### [v1.0.1]

- Extension Logo
- Screenshot in the README file.
- add: a "Getting Started" section to the README.

### [v1.0.0]

- View log files in the `var/log` directory of your Magento project.
- Open log files directly in the editor by clicking on them in the tree view.
- Expand log files to view individual lines.
- Clear all log files with a single command.
- Status bar item showing the number of log entries.
- Badge in the tree view showing the total number of log entries.
- Repository field in `package.json`.
- Status bar item now shows the total number of log entries instead of the number of log files.
- Updated README to reflect the change in the status bar item text.
