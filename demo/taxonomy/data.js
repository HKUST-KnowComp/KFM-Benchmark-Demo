window.KFM_MAP = [
  {
    "id": "predict-table",
    "status": "measured",
    "title": [
      "Rice 品种",
      "Rice variety"
    ],
    "evidence": [
      "用 7 个标准化特征和两个训练类中心，判断 762 粒稻米的品种。",
      "Classify 762 grains from seven standardized features and two training centroids."
    ],
    "gap": [
      "迁移到新产地和品种。",
      "Transfer to unseen origins and varieties."
    ],
    "metrics": "Accuracy",
    "docs": [
      "real-results",
      "real-model-audit"
    ],
    "view": "real/index.html#leaderboard",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.6627296587926509,
        0.047244094488188976
      ],
      "metric": "accuracy",
      "n": 762,
      "baseline": "Nearest centroid",
      "scores": {
        "accuracy": [
          [
            0.9225721784776902,
            0.9225721784776902
          ],
          [
            0.46281714785651795,
            0.45931758530183725,
            0.4304461942257218,
            0.49868766404199477
          ],
          [
            0.615485564304462,
            0.615485564304462,
            0.6220472440944882,
            0.6089238845144357
          ]
        ]
      }
    }
  },
  {
    "id": "predict-text",
    "status": "measured",
    "title": [
      "文本域外检测",
      "Out-of-scope text"
    ],
    "evidence": [
      "CLINC150 全部 5,500 条测试消息。提供一条训练集近邻，判断是否超出服务范围。",
      "All 5,500 CLINC150 messages with one training neighbor. Detect unsupported requests."
    ],
    "gap": [
      "公开来源有训练暴露。补测零示例与完整意图目录。",
      "Exposed public source. Test zero-shot and a full intent directory."
    ],
    "metrics": "AP · AUROC · Brier",
    "docs": [
      "extension-reference",
      "jev-extension"
    ],
    "view": "extension/index.html#reference",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.09872727272727273,
        0.05327272727272727
      ],
      "metric": "ap",
      "n": 5500,
      "baseline": "Char TF-IDF + LR",
      "scores": {
        "accuracy": [
          [
            0.8310909090909091,
            0.8310909090909091
          ],
          [
            0.7613939393939395,
            0.7654545454545455,
            0.761090909090909,
            0.7576363636363637
          ],
          [
            0.8572727272727273,
            0.858,
            0.8590909090909091,
            0.8547272727272728
          ]
        ],
        "ap": [
          [
            0.5256088703907974,
            0.5256088703907974
          ],
          [
            0.6453688910329278,
            0.6505191141050035,
            0.6394722983753544,
            0.6461152606184256
          ],
          [
            0.5922924655892748,
            0.5903914526435109,
            0.5923630486459688,
            0.5941228954783448
          ]
        ],
        "auc": [
          [
            0.7980131111111111,
            0.7980131111111111
          ],
          [
            0.8597183333333334,
            0.8596948888888889,
            0.8620987777777778,
            0.8573613333333333
          ],
          [
            0.842436111111111,
            0.8411502222222221,
            0.8454204444444444,
            0.8407376666666667
          ]
        ],
        "brier": [
          [
            0.14317074135373775,
            0.14317074135373775
          ],
          [
            0.2248601399835742,
            0.22006812389733849,
            0.22593814566383952,
            0.22857415038954457
          ],
          [
            0.1394459204702958,
            0.1386431014237552,
            0.13803056264267788,
            0.14166409734445434
          ]
        ]
      }
    }
  },
  {
    "id": "predict-kg",
    "status": "measured",
    "title": [
      "服务关系预测",
      "Service links"
    ],
    "evidence": [
      "OurAirports 留出国家的 2,048 个站点。根据类型和洲预测未展示的定期服务关系。",
      "Predict a hidden service edge for 2,048 sites in held-out countries from type and continent."
    ],
    "gap": [
      "只有 31 种可见特征组合。扩到多关系和大量候选尾实体。",
      "Only 31 input patterns. Extend to many relations and tail candidates."
    ],
    "metrics": "AP · MRR · Brier",
    "docs": [
      "expansion-round3",
      "unified-delivery"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.7373046875,
        0.7314453125
      ],
      "metric": "ap",
      "n": 2048,
      "baseline": "Smoothed graph counts",
      "scores": {
        "accuracy": [
          [
            0.97314453125,
            0.97314453125
          ],
          [
            0.5139973958333334,
            0.52783203125,
            0.5087890625,
            0.50537109375
          ],
          [
            0.49267578125,
            0.47900390625,
            0.49755859375,
            0.50146484375
          ]
        ],
        "ap": [
          [
            0.6381059263271779,
            0.6381059263271779
          ],
          [
            0.0490805381522042,
            0.049780097597329334,
            0.04565769007309266,
            0.05180382678619062
          ],
          [
            0.16169481512845732,
            0.1829369862904444,
            0.14716925198841596,
            0.15497820710651164
          ]
        ],
        "auc": [
          [
            0.8953297221548494,
            0.8953297221548494
          ],
          [
            0.46864203519551567,
            0.4843533565095534,
            0.4423720591802085,
            0.479200689896785
          ],
          [
            0.6529531714591137,
            0.641687552213868,
            0.6658177702320317,
            0.6513541919314415
          ]
        ],
        "brier": [
          [
            0.029256846030756935,
            0.029256846030756935
          ],
          [
            0.3771950001420638,
            0.36704621390495584,
            0.3797724778557992,
            0.38476630866543615
          ],
          [
            0.5189677350083152,
            0.5312863759737676,
            0.5152565885438884,
            0.5103602405072893
          ]
        ],
        "mrr": [
          [
            0.986572265625,
            0.986572265625
          ],
          [
            0.7569986979166666,
            0.763916015625,
            0.75439453125,
            0.752685546875
          ],
          [
            0.746337890625,
            0.739501953125,
            0.748779296875,
            0.750732421875
          ]
        ]
      }
    }
  },
  {
    "id": "predict-rules",
    "status": "measured",
    "title": [
      "违规风险预测",
      "Violation risk"
    ],
    "evidence": [
      "执行前判断 512 个计划是否违规。训练仅含单独的总量和上限规则，测试改为合取和异或。",
      "Predict 512 violations before execution. Train on simple limits and test conjunction or XOR."
    ],
    "gap": [
      "森林只见数值。补充可读规则的专用基线。",
      "The forest sees numbers only. Add a rule-aware learner."
    ],
    "metrics": "AP · AUROC · Brier",
    "docs": [
      "learning-solvers"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.736328125,
        0.0
      ],
      "metric": "ap",
      "n": 512,
      "baseline": "Random forest (source rules)",
      "scores": {
        "accuracy": [
          [
            0.6640625,
            0.6640625
          ],
          [
            0.5071614583333334,
            0.509765625,
            0.51171875,
            0.5
          ],
          [
            0.306640625,
            0.306640625,
            0.306640625,
            0.306640625
          ]
        ],
        "ap": [
          [
            0.5639106271704957,
            0.5639106271704957
          ],
          [
            0.3074435361236311,
            0.3064188193646467,
            0.32491182426356136,
            0.2909999647426853
          ],
          [
            0.27728158625692984,
            0.27646874595637866,
            0.2714585178926295,
            0.2839174949217813
          ]
        ],
        "auc": [
          [
            0.806468108011124,
            0.806468108011124
          ],
          [
            0.478430668939326,
            0.48428276666367637,
            0.49889656409796357,
            0.45211267605633804
          ],
          [
            0.4613378786519542,
            0.4527585897550911,
            0.45673275320714096,
            0.4745222929936305
          ]
        ],
        "brier": [
          [
            0.2140339195009162,
            0.2140339195009162
          ],
          [
            0.435922376714655,
            0.4343157913683621,
            0.4302481564706919,
            0.44320318230491085
          ],
          [
            0.693142705234318,
            0.693135727302685,
            0.6931329350728477,
            0.6931594533274212
          ]
        ]
      }
    }
  },
  {
    "id": "infer-table",
    "status": "measured",
    "title": [
      "跨表连接",
      "Table joins"
    ],
    "evidence": [
      "Online Retail II 的 566 个跨表问题。按编号连接商品与销售表，比较两个商品的销售额。",
      "Join products and sales by ID on 566 Online Retail II questions and compare revenue."
    ],
    "gap": [
      "名称和键为临时编码，未测真实脏键。",
      "Temporary names and keys. Test noisy identifiers next."
    ],
    "metrics": "Accuracy",
    "docs": [
      "knowledge-results",
      "extension-sheet",
      "beyond-results"
    ],
    "view": "beyond/index.html#workbook",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.7279151943462897,
        0.32332155477031804
      ],
      "metric": "accuracy",
      "n": 566,
      "baseline": "ID join",
      "scores": {
        "accuracy": [
          [
            1.0,
            1.0
          ],
          [
            0.47644287396937574,
            0.4628975265017668,
            0.4840989399293286,
            0.4823321554770318
          ],
          [
            0.5382803297997645,
            0.5212014134275619,
            0.5565371024734982,
            0.5371024734982333
          ]
        ]
      }
    }
  },
  {
    "id": "infer-text",
    "status": "measured",
    "title": [
      "上下文词性",
      "POS in context"
    ],
    "evidence": [
      "UD English EWT 的 2,001 个句子各取一个单词，恢复其词性。采用九类标签。",
      "Recover a nine-way tag for one word in each of 2,001 UD English EWT sentences."
    ],
    "gap": [
      "局部标注结果不能替代原 17 类全句解码。",
      "Keep separate from full-sentence, 17-tag decoding."
    ],
    "metrics": "Accuracy",
    "docs": [
      "beyond-results",
      "real-nlp-search"
    ],
    "view": "beyond/index.html#compare",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.7501249375312344,
        0.7471264367816092
      ],
      "metric": "accuracy",
      "n": 2001,
      "baseline": "Word majority",
      "scores": {
        "accuracy": [
          [
            0.8200899550224887,
            0.8200899550224887
          ],
          [
            0.31434282858570717,
            0.31984007996002,
            0.30634682658670664,
            0.3168415792103948
          ],
          [
            0.3683158420789605,
            0.3808095952023988,
            0.3553223388305847,
            0.36881559220389803
          ]
        ]
      }
    }
  },
  {
    "id": "infer-kg",
    "status": "measured",
    "title": [
      "两跳图计数",
      "Two-hop counts"
    ],
    "evidence": [
      "从 OurAirports 抽取 512 个有类型的子图，沿站点、地区、国家统计有服务的站点。",
      "Count served sites through regions and countries in 512 typed OurAirports subgraphs."
    ],
    "gap": [
      "恒答 0 可得 75.20%。请切换查看非零题准确率。",
      "Always answering 0 gives 75.20%. Inspect nonzero accuracy."
    ],
    "metrics": "Accuracy",
    "docs": [
      "knowledge-results",
      "ontology-graph"
    ],
    "view": "knowledge/index.html#graph",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.98828125,
        0.49609375
      ],
      "metric": "accuracy",
      "n": 512,
      "baseline": "Two-hop count",
      "scores": {
        "accuracy": [
          [
            1.0,
            1.0
          ],
          [
            0.10611979166666667,
            0.107421875,
            0.08984375,
            0.12109375
          ],
          [
            0.6119791666666666,
            0.6171875,
            0.6015625,
            0.6171875
          ]
        ],
        "nonzero_exact": [
          [
            1.0,
            1.0
          ],
          [
            0.11023622047244093,
            0.10236220472440945,
            0.10236220472440945,
            0.12598425196850394
          ],
          [
            0.2388451443569554,
            0.2125984251968504,
            0.25196850393700787,
            0.25196850393700787
          ]
        ],
        "zero_exact": [
          [
            1.0,
            1.0
          ],
          [
            0.10476190476190476,
            0.10909090909090909,
            0.08571428571428572,
            0.11948051948051948
          ],
          [
            0.7350649350649352,
            0.7506493506493507,
            0.7168831168831169,
            0.7376623376623377
          ]
        ],
        "macro_recall": [
          [
            1.0,
            1.0
          ],
          [
            0.10257998706274568,
            0.07371995820271682,
            0.09335721749514854,
            0.1406627854903717
          ],
          [
            0.4144747972334179,
            0.35523212419764144,
            0.4680623973727422,
            0.42012987012987013
          ]
        ]
      }
    }
  },
  {
    "id": "infer-rules",
    "status": "measured",
    "title": [
      "逻辑蕴含",
      "Entailment"
    ],
    "evidence": [
      "384 个蕴含图。给定初始事实，判断能否推出目标事实。",
      "Given one fact, decide if a target follows in 384 implication graphs."
    ],
    "gap": [
      "扩展到例外条款和冲突消解。",
      "Include exceptions and conflicting rules."
    ],
    "metrics": "Accuracy",
    "docs": [
      "extension-lexical",
      "beyond-results",
      "extension-robust"
    ],
    "view": "extension/index.html#lexical",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.5963541666666666,
        0.109375
      ],
      "metric": "accuracy",
      "n": 384,
      "baseline": "Forward chaining",
      "scores": {
        "accuracy": [
          [
            1.0,
            1.0
          ],
          [
            0.5503472222222222,
            0.5572916666666666,
            0.5286458333333334,
            0.5651041666666666
          ],
          [
            0.49565972222222227,
            0.5052083333333334,
            0.4973958333333333,
            0.484375
          ]
        ]
      }
    }
  },
  {
    "id": "optimize-table",
    "status": "measured",
    "title": [
      "表格资源分配",
      "Lot allocation"
    ],
    "evidence": [
      "在 570 张零售表上选择两批订单，在容量内最大化收入。数量与单价来自真实交易，容量为模拟值。",
      "Choose two lots under capacity in 570 retail tables. Quantities and prices are observed, capacity is simulated."
    ],
    "gap": [
      "扩到真实库存动态和更长计划。",
      "Test dynamic inventories and longer horizons."
    ],
    "metrics": "Optimal · Feasible · Gap",
    "docs": [
      "solver-time-budget"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.9771929824561404,
        0.9333333333333333
      ],
      "metric": "optimal",
      "n": 570,
      "baseline": "Enumeration",
      "scores": {
        "optimal": [
          [
            1.0,
            1.0
          ],
          [
            0.1730994152046784,
            0.15964912280701754,
            0.20175438596491227,
            0.15789473684210525
          ],
          [
            0.16783625730994153,
            0.15964912280701754,
            0.17543859649122806,
            0.16842105263157894
          ]
        ],
        "feasible": [
          [
            1.0,
            1.0
          ],
          [
            0.519298245614035,
            0.5157894736842106,
            0.5385964912280702,
            0.5035087719298246
          ],
          [
            0.4391812865497076,
            0.4473684210526316,
            0.42105263157894735,
            0.44912280701754387
          ]
        ],
        "gap": [
          [
            0.0,
            0.0
          ],
          [
            0.612522799283485,
            0.6211429502803606,
            0.5871121606181712,
            0.629313286951923
          ],
          [
            0.6523402172821932,
            0.6461861439931387,
            0.6653139698911955,
            0.6455205379622454
          ]
        ]
      }
    }
  },
  {
    "id": "optimize-text",
    "status": "measured",
    "title": [
      "文本建模求解",
      "Text to program"
    ],
    "evidence": [
      "512 道自然语言题，每题选一个整数规划模型，交给固定求解器。按原题验解。",
      "Select one integer program per description and solve it. Verify 512 solutions against the original constraints."
    ],
    "gap": [
      "仅测八选一。下一步开放生成模型和变量。",
      "Eight candidates. Free-form modeling is open."
    ],
    "metrics": "Optimal · Program · Gap",
    "docs": [
      "extension-lexical",
      "modern-solvers"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.986328125,
        0.943359375
      ],
      "metric": "optimal",
      "n": 512,
      "baseline": "Mention order + ILP",
      "scores": {
        "optimal": [
          [
            0.376953125,
            0.376953125
          ],
          [
            0.3098958333333333,
            0.306640625,
            0.32421875,
            0.298828125
          ],
          [
            0.37890625,
            0.404296875,
            0.3515625,
            0.380859375
          ]
        ],
        "feasible": [
          [
            0.521484375,
            0.521484375
          ],
          [
            0.6015625,
            0.595703125,
            0.60546875,
            0.603515625
          ],
          [
            0.6061197916666666,
            0.62890625,
            0.58203125,
            0.607421875
          ]
        ],
        "program": [
          [
            0.2578125,
            0.2578125
          ],
          [
            0.13151041666666666,
            0.1484375,
            0.130859375,
            0.115234375
          ],
          [
            0.19661458333333334,
            0.20703125,
            0.1875,
            0.1953125
          ]
        ],
        "gap": [
          [
            0.5571528889297114,
            0.5571528889297114
          ],
          [
            0.5249886280168589,
            0.5238992644483822,
            0.5218409272314628,
            0.5292256923707317
          ],
          [
            0.503674145027612,
            0.47753041691983367,
            0.5312021607852112,
            0.502289857377791
          ]
        ]
      }
    }
  },
  {
    "id": "optimize-kg",
    "status": "measured",
    "title": [
      "图组合优化",
      "Graph selection"
    ],
    "evidence": [
      "512 个 OurAirports 子图。在八个候选站点对中兼顾地区约束、跨国覆盖、类型和服务。",
      "Select from eight pairs in 512 OurAirports subgraphs under regional, coverage and service constraints."
    ],
    "gap": [
      "测试无候选菜单的子图搜索。",
      "Test unrestricted subgraph search."
    ],
    "metrics": "Optimal · Feasible · Gap",
    "docs": [
      "modern-solvers",
      "modern-solver-methods"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.98828125,
        0.94921875
      ],
      "metric": "optimal",
      "n": 512,
      "baseline": "Enumeration",
      "scores": {
        "optimal": [
          [
            1.0,
            1.0
          ],
          [
            0.3645833333333333,
            0.3671875,
            0.39453125,
            0.33203125
          ],
          [
            0.4524739583333333,
            0.443359375,
            0.44921875,
            0.46484375
          ]
        ],
        "feasible": [
          [
            1.0,
            1.0
          ],
          [
            0.8483072916666666,
            0.8359375,
            0.86328125,
            0.845703125
          ],
          [
            0.8600260416666666,
            0.86328125,
            0.85546875,
            0.861328125
          ]
        ],
        "gap": [
          [
            0.0,
            0.0
          ],
          [
            0.298123863260582,
            0.30099671378968257,
            0.27848927331349205,
            0.31488560267857146
          ],
          [
            0.2579029224537037,
            0.2595044332837302,
            0.26036861359126984,
            0.25383572048611114
          ]
        ]
      }
    }
  },
  {
    "id": "optimize-rules",
    "status": "measured",
    "title": [
      "二元优化",
      "Binary optimization"
    ],
    "evidence": [
      "384 道二次目标题，选择满足预算且收益最高的三位二元向量。",
      "Choose an optimal feasible three-bit vector on 384 quadratic objectives with budgets."
    ],
    "gap": [
      "另见大规模连续求解。小题不能检验长步优化。",
      "See also continuous solvers. Short choices do not test long horizons."
    ],
    "metrics": "Optimal · Feasible · Gap",
    "docs": [
      "tabpfn-solver-baselines",
      "solver-time-budget",
      "modern-solvers"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": false,
    "study": {
      "changed": [
        0.984375,
        0.9557291666666666
      ],
      "metric": "optimal",
      "n": 384,
      "baseline": "Enumeration",
      "scores": {
        "optimal": [
          [
            1.0,
            1.0
          ],
          [
            0.1449652777777778,
            0.1171875,
            0.1796875,
            0.13802083333333334
          ],
          [
            0.19444444444444442,
            0.19010416666666666,
            0.203125,
            0.19010416666666666
          ]
        ],
        "feasible": [
          [
            1.0,
            1.0
          ],
          [
            0.671875,
            0.6432291666666666,
            0.6848958333333334,
            0.6875
          ],
          [
            0.7760416666666666,
            0.7916666666666666,
            0.7369791666666666,
            0.7994791666666666
          ]
        ],
        "gap": [
          [
            0.0,
            0.0
          ],
          [
            0.6497464082728369,
            0.6735406890393104,
            0.614867290371898,
            0.6608312454073024
          ],
          [
            0.6042429529469163,
            0.6127830303372704,
            0.6015937566144367,
            0.5983520718890422
          ]
        ]
      }
    }
  },
  {
    "id": "decide-table",
    "status": "measured",
    "title": [
      "推荐策略价值",
      "Policy value"
    ],
    "evidence": [
      "Open Bandit 随机日志，45 组人群和位置共 383,516 次展示。估计选商品池后的点击率。",
      "Estimate item-pool policy CTR from 383,516 randomized Open Bandit impressions across 45 segment-slot groups."
    ],
    "gap": [
      "仅估计单位置收益，未测整页干预或上线回报。",
      "Single-slot estimate. Slate effects and deployment remain open."
    ],
    "metrics": "IPS · SNIPS",
    "docs": [
      "extension-uplift",
      "unified-entry"
    ],
    "view": "extension/index.html#uplift",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.8888888888888888,
        0.8
      ],
      "metric": "ips",
      "n": 45,
      "baseline": "Smoothed training CTR",
      "scores": {
        "ips": [
          [
            0.0039528989664055734,
            0.0039528989664055734
          ],
          [
            0.0036365279849254442,
            0.0037338729023039456,
            0.0036817238394226057,
            0.0034939872130497814
          ],
          [
            0.0040745801131287,
            0.00407805671732079,
            0.0040154778418631815,
            0.00413020578020213
          ]
        ],
        "snips": [
          [
            0.003974329397453912,
            0.003974329397453912
          ],
          [
            0.003643007567631649,
            0.003736171989146316,
            0.0037019946724835876,
            0.0034908560412650444
          ],
          [
            0.004100438018378502,
            0.004090899579401118,
            0.004054722962370065,
            0.004155691513364326
          ]
        ]
      }
    }
  },
  {
    "id": "decide-text",
    "status": "measured",
    "title": [
      "Jev 文本决策",
      "Jev routing"
    ],
    "evidence": [
      "CLINC150 公开来源。用域外分数分配受理、拒识和转人工，最多 10% 人工。每条平均成本越低越好。",
      "Route all public CLINC150 test messages from OOS scores with at most 10% review. Lower mean cost is better."
    ],
    "gap": [
      "成本为模拟设定。未用 Jev 私有题，未测模型直接决策。",
      "Simulated costs. No private Jev items or direct action prompts."
    ],
    "metrics": "Cost ↓ · Review",
    "docs": [
      "jev-extension",
      "extension-reference"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.1358181818181818,
        0.0649090909090909
      ],
      "metric": "cost",
      "n": 5500,
      "baseline": "Char TF-IDF + LR",
      "scores": {
        "cost": [
          [
            0.607,
            0.607
          ],
          [
            0.34874242424242424,
            0.34454545454545454,
            0.3462272727272727,
            0.35545454545454547
          ],
          [
            0.5820909090909091,
            0.5788636363636364,
            0.5767272727272728,
            0.5906818181818182
          ]
        ],
        "review": [
          [
            0.1,
            0.1
          ],
          [
            0.06333333333333334,
            0.06254545454545454,
            0.06418181818181819,
            0.06327272727272727
          ],
          [
            0.014666666666666666,
            0.014363636363636363,
            0.014545454545454545,
            0.01509090909090909
          ]
        ],
        "false_accept": [
          [
            0.638,
            0.638
          ],
          [
            0.156,
            0.157,
            0.151,
            0.16
          ],
          [
            0.6083333333333333,
            0.605,
            0.603,
            0.617
          ]
        ],
        "false_reject": [
          [
            0.0024444444444444444,
            0.0024444444444444444
          ],
          [
            0.2335555555555556,
            0.22755555555555557,
            0.23577777777777778,
            0.23733333333333334
          ],
          [
            0.03103703703703704,
            0.03088888888888889,
            0.030444444444444444,
            0.03177777777777778
          ]
        ],
        "no_review": [
          [
            0.7050909090909091,
            0.7050909090909091
          ],
          [
            0.38272727272727275,
            0.37672727272727274,
            0.3836363636363636,
            0.38781818181818184
          ],
          [
            0.5933939393939395,
            0.5883636363636363,
            0.5890909090909091,
            0.6027272727272728
          ]
        ],
        "double_budget": [
          [
            0.4572727272727273,
            0.4572727272727273
          ],
          [
            0.34874242424242424,
            0.34454545454545454,
            0.3462272727272727,
            0.35545454545454547
          ],
          [
            0.5820909090909091,
            0.5788636363636364,
            0.5767272727272728,
            0.5906818181818182
          ]
        ],
        "high_fee": [
          [
            0.6347272727272727,
            0.6347272727272727
          ],
          [
            0.37315151515151507,
            0.36818181818181817,
            0.37172727272727274,
            0.3795454545454545
          ],
          [
            0.5898181818181819,
            0.5860909090909091,
            0.5845454545454546,
            0.5988181818181818
          ]
        ],
        "symmetric": [
          [
            0.15740909090909092,
            0.15740909090909092
          ],
          [
            0.2318939393939394,
            0.22645454545454546,
            0.2339090909090909,
            0.23531818181818182
          ],
          [
            0.14072727272727273,
            0.13977272727272727,
            0.13936363636363636,
            0.14304545454545456
          ]
        ]
      }
    }
  },
  {
    "id": "decide-kg",
    "status": "measured",
    "title": [
      "供应中断决策",
      "Supply recovery"
    ],
    "evidence": [
      "407 个新生成的供应图。在备选主供和备供组合中，按替代关系、库存与中断概率选择。",
      "Select a primary and backup using substitution, stock and disruption probabilities in 407 simulated graphs."
    ],
    "gap": [
      "只测一次中断。扩到多轮再规划。",
      "One disruption. Multi-stage replanning remains open."
    ],
    "metrics": "Cost ↓ · Regret",
    "docs": [
      "unified-delivery",
      "unified-representation"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.9828009828009828,
        0.9557739557739557
      ],
      "metric": "cost",
      "n": 407,
      "baseline": "Cheapest primary",
      "scores": {
        "cost": [
          [
            16.65995085995086,
            16.65995085995086
          ],
          [
            41.314660114660114,
            41.42776412776412,
            39.34422604422605,
            43.171990171990174
          ],
          [
            38.96117936117936,
            38.82948402948403,
            39.078132678132675,
            38.975921375921374
          ]
        ],
        "feasible": [
          [
            1.0,
            1.0
          ],
          [
            0.4283374283374283,
            0.4226044226044226,
            0.47665847665847666,
            0.3857493857493858
          ],
          [
            0.47829647829647826,
            0.47911547911547914,
            0.4742014742014742,
            0.48157248157248156
          ]
        ],
        "regret": [
          [
            1.7943488943488946,
            1.7943488943488946
          ],
          [
            26.449058149058146,
            26.56216216216216,
            24.478624078624076,
            28.306388206388203
          ],
          [
            24.095577395577397,
            23.963882063882068,
            24.21253071253071,
            24.110319410319413
          ]
        ]
      }
    }
  },
  {
    "id": "decide-rules",
    "status": "measured",
    "title": [
      "规则更新决策",
      "Policy updates"
    ],
    "evidence": [
      "384 次预算、偏好与豁免变化。选择合规行动或拒绝，违规扣 10 分。",
      "Act or decline after budget, preference and exception updates in 384 scenarios. Violations score −10."
    ],
    "gap": [
      "下一步测连续多次更新后的策略。",
      "Test repeated changes within one episode."
    ],
    "metrics": "Utility · Violations",
    "docs": [
      "unified-delivery",
      "unified-representation"
    ],
    "view": "",
    "llm": [
      "Qwen3-1.7B",
      "Qwen3-4B"
    ],
    "added": true,
    "study": {
      "changed": [
        0.9713541666666666,
        0.3411458333333333
      ],
      "metric": "utility",
      "n": 384,
      "baseline": "Frozen rules",
      "scores": {
        "utility": [
          [
            2.6770833333333335,
            2.6770833333333335
          ],
          [
            -4.78125,
            -5.057291666666667,
            -4.513020833333333,
            -4.7734375
          ],
          [
            -2.448784722222222,
            -2.4661458333333335,
            -2.4479166666666665,
            -2.4322916666666665
          ]
        ],
        "violation": [
          [
            0.14583333333333334,
            0.14583333333333334
          ],
          [
            0.6119791666666666,
            0.6302083333333334,
            0.59375,
            0.6119791666666666
          ],
          [
            0.5763888888888888,
            0.5755208333333334,
            0.5729166666666666,
            0.5807291666666666
          ]
        ],
        "regret": [
          [
            2.9270833333333335,
            2.9270833333333335
          ],
          [
            10.385416666666666,
            10.661458333333334,
            10.1171875,
            10.377604166666666
          ],
          [
            8.052951388888891,
            8.0703125,
            8.052083333333334,
            8.036458333333334
          ]
        ]
      }
    }
  }
];
