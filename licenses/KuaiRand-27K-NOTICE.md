# KuaiRand-27K data notice

Source: KuaiRand: An Unbiased Sequential Recommendation Dataset with Randomly Exposed Videos.
Chongming Gao, Shijun Li, Yuan Zhang, Jiawei Chen, Biao Li, Wenqiang Lei, Peng Jiang, Xiangnan He. CIKM 2022, pp. 3953–3957.
DOI: https://doi.org/10.1145/3511808.3557624
Dataset: https://kuairand.com/ ; https://zenodo.org/records/10439422

The author README, pinned at f8dbf6678b3c9594050e3e813aeff0c942260ec4,
links all three dataset variants, the 27K archive checksum, and CC BY-SA 4.0:
https://github.com/chongminggao/KuaiRand/blob/f8dbf6678b3c9594050e3e813aeff0c942260ec4/README.md
Full author license: https://github.com/chongminggao/KuaiRand/blob/f8dbf6678b3c9594050e3e813aeff0c942260ec4/LICENSE
License text: KuaiRand-CC-BY-SA-4.0.txt; https://creativecommons.org/licenses/by-sa/4.0/

Zenodo metadata separately says CC BY 4.0. KFM records this discrepancy and follows the author's CC BY-SA 4.0 declaration; it does not treat the Zenodo tag as permission to remove ShareAlike. Retain author attribution, license, notices and modification statements. Redistributed adapted data remain under CC BY-SA 4.0 (or an allowed compatible license). Commercial use is allowed under these conditions. No author endorsement is implied.

KFM changes: select all five raw interaction logs; omit full-period user/video statistical features; split using time_ms at 2022-04-22 and 2022-04-29 midnight UTC+08; exclude pre-Apr-29 random exposures; convert to Parquet; expose three binary feedback targets on separate standard/random test distributions. Preserve all retained records without negative undersampling. 1K is a subset and is not added to 27K scale. Code MIT does not replace this data license. Known source-family foundation pretraining means reference-only use in KFM, not the common screened suite.

Full archive inspection (2026-11-07): 13 entries, including 10 CSV files, one example Python loader and two directories. No embedded LICENSE or README. This notice attaches the externally pinned author license; it does not claim the archive contained a license file. Supplementary semantic/category/caption files outside the pinned archive are not included.
