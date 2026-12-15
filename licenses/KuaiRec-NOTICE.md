# KuaiRec attribution and data license

KuaiRec: A Fully-Observed Dataset and Insights for Evaluating Recommender Systems.
Chongming Gao, Shijun Li, Wenqiang Lei, Jiawei Chen, Biao Li, Peng Jiang,
Xiangnan He, Jiaxin Mao, Tat-Seng Chua. CIKM 2022, pages 540–550.
DOI: https://doi.org/10.1145/3511808.3557220

Author site: https://kuairec.com/
Pinned author repository: https://github.com/chongminggao/KuaiRec/tree/a22f13b07d8b9d6b15e0cec2e97393f2bb0c40b3
Archive: https://zenodo.org/records/18164998

The author repository and embedded archive LICENSE declare CC BY-SA 4.0.
Retain attribution, license, indication of modifications and applicable ShareAlike
conditions when redistributing original or adapted data. The full license is
included as CC-BY-SA-4.0.txt. Zenodo metadata also contains a CC BY 4.0 label;
KFM records that evidence but follows the embedded and repository BY-SA terms.
No author endorsement is implied.

KFM modifications: use original small matrix as evaluation; exclude its user-video
pairs from the big matrix; split remaining pairs into training and validation by
a fixed hash; retain only IDs and video duration as predictors; convert to Parquet;
separate targets; derive long-watch from watch_ratio > 2. No observed-like claim.
