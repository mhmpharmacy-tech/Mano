# Android Atlas category acceptance

PR #1152 reorganizes navigation without adding, renaming, or remapping products. The unit test compares shelf keys with the actual category labels and checks each is present once. Pictograms are category icons, not product pack images.

Manual Android acceptance: select one category in each shelf, confirm the selected category and the results agree; reset through «همه محصولات»; verify exact strength search and comparison still work. Review text scaling and Persian RTL on a narrow screen. Automated test success does not substitute for this device check or Android distribution evidence.
