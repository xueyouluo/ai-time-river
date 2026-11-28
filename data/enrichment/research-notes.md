# 研究人物与大学机构补充复查记录

复查日：2026-11-27。事实截止：2026-11-26。交付文件：`research.mjs`，443 条事件、447 个来源，其中论文／研究报告 395 条，其他研究、机构建设、代码、竞赛及荣誉节点 48 条。全部为静态对象，每条显式给出 `emotion` 和 `spotlight`；58 条有重大标题，其余明确关闭。未改人物保留名单，未增加独立人物。

## 计数口径及覆盖

以下使用父任务接入各组补充后的实际页面数据，由 `loadCoverageContext('output').measure(id)` 计算；不是本模块单独贡献数。`uniqueSourced` 排除估计日期，并合并已知同次创办、收购、奖项的重复叙述及同题论文。可见节点数还包含估计和重复叙述，不能作为 30 条目标口径。

| 人物 | uniqueSourced | 可见节点 |
| --- | ---: | ---: |
| Geoffrey Hinton | 46 | 54 |
| Yann LeCun | 33 | 36 |
| Yoshua Bengio | 50 | 54 |
| 李飞飞 | 37 | 41 |
| 吴恩达 | 34 | 34 |
| 汤晓鸥 | 45 | 46 |
| Alex Krizhevsky | 20 | 24 |
| Jeff Dean | 38 | 38 |
| Quoc Le | 59 | 59 |
| Ian Goodfellow | 42 | 42 |
| 何恺明 | 73 | 76 |
| 任少卿 | 30 | 34 |
| 孙剑 | 67 | 70 |
| Ashish Vaswani | 31 | 31 |
| Noam Shazeer | 41 | 41 |
| Jacob Devlin | 37 | 37 |
| 谢赛宁 | 48 | 51 |

| 机构 | uniqueSourced | 可见节点 |
| --- | ---: | ---: |
| 多伦多大学 | 31 | 32 |
| 清华大学 | 99 | 100 |
| 斯坦福大学 | 89 | 89 |
| MIT | 31 | 31 |
| 普林斯顿大学 | 35 | 35 |
| 卡内基梅隆大学 | 38 | 38 |
| 中国科学技术大学 | 38 | 39 |
| 加州大学伯克利分校 | 31 | 31 |
| 蒙特利尔大学 | 35 | 35 |
| 剑桥大学 | 33 | 33 |
| 微软亚洲研究院（交叉补充） | 32 | 32 |

剑桥的后续 23 条机构节点由父任务补充，本模块只保留有原始署名的共同论文关联。没有用学者后来任职的学校反推早期论文，也没有把学校自身研究活动记作该校每位学者的个人成果。

## 主要证据及处理方式

- 论文初筛使用 arXiv 官方 Atom 接口的题名、作者与 `published` 字段，结合原作者发表表和论文原文核对。作者检索结果中有同名者：排除了无相应合作者／方向支持的 Quoc Le 安全类论文、其他 Jian Sun，以及其他 Andrew Ng、Jeff Dean 名字命中。不是将姓名搜索结果整批入库。
- 孙剑的 [本人完整发表目录](https://www.jiansun.org/publications.html) 支持早年 CVPR、ICCV、ECCV、SIGGRAPH 等作品的真实年份及作者。原个人网站部分 PDF 返回 403，已改用微软研究院、CVF 或原作者现有镜像中的原始 PDF；同一篇只留一个事件，不因换镜像生成新节点。非 arXiv 论文附加本人目录来源以支持出版年份。
- Devlin 的早期机器翻译与语言模型作品使用 [ACL Anthology 本人作品目录](https://aclanthology.org/people/jacob-devlin/) 定位，再读每篇原论文页面的标准引用元数据。年月不足具体日的保持年／月精度。
- 机构关联优先依据论文首页作者单位。微软亚洲研究院补充核对了孙剑的 17 份早期原文；只有原文明确 Asia，或独立微软官方团队公告明确该项工作的院属时才关联 `msra`。泛称 Microsoft 的其他论文保留 `microsoft`，没有全部转成 MSRA。
- MIT 的额外 11 个节点来自 MIT News 的原创研究／合作公告；伯克利 4 个节点来自 BAIR 原团队项目介绍。科大额外 20 个节点读取学院原公告全文，涵盖机器人、自适应感知、智能教育、数据质量、音乐生成等。没有采用例行访问、中期检查、无题名的“接收若干论文”等信息凑数。
- 论文日期为 arXiv 首次公开，作者元数据及所读原稿可能反映后续修订版；未将每次修订、会议版和宣传稿再拆成一条。本文不声称逐版全文研究沿革已经全部审计。摘要只作题旨核对，没有将自动抓取的长摘要直接复制到产品。
- 较早研究没有 arXiv 时保留正式出版年份，未据 URL 文件名猜日。例如 Alex 的 CUDA 报告虽然位于 `CUDA08` 目录，首页写明 **2009-04-16**，故用 2009 年日期。
- 任少卿的 2026 MM-Future、FPD-Drive 和 Gamer，核对原文首页的 NIO、USTC 署名或 `sqren@ustc.edu.cn`，确认身份再关联。Gamer 是游戏长程交互研究，未写成自动驾驶论文。
- 奖项与论文是不同事实，同一奖项不因公告／典礼拆成两条。ICCV 2025 Helmholtz 奖对应 **Delving Deep into Rectifiers**；Faster R-CNN 对应 NeurIPS 2025 时间检验奖；ResNet 对应 CVPR 2016 最佳论文及 CVPR 2026 十年影响力奖。2023 未来科学大奖沿用父任务修复后的原记录，不另新增。
- 同届 ImageNet 的多个赛道合并，同届 COCO 检测与分割合并，两个独立竞赛各一条；同届 RoboCup 的多个结果也合并。奖项年份与实际公告／颁奖时间不混用。
- 机构署名独立审计时发现 Deep Speech（arXiv:1408.2873）摘要的 `fairly` 被误识别为 FAIR，已去掉错误 Meta 关联。保留的 46 条 Meta 关联逐个核对了原文作者署名。

情绪是叙事编辑判断：研究成果通常为轻度正面；安全、治理、限制讨论等依据各条具体题旨可为中性。论文发表不自动成为重大生涯转折。标注写入静态记录，运行时不根据类型套默认情绪。

## Alex 的明确不足

Alex 最终只有 **20 条有来源的独立事实**。继续查了其多伦多大学个人主页、全部公开发表列表、早期 GPU 课程报告、公开代码更新、arXiv 作者记录、Dessa 官方介绍、2015 年多大校友通讯，以及计算机历史博物馆原始 AlexNet 代码保存公告。

未把硕士论文与 CIFAR 数据介绍强行拆成多个同一研究节点；未给无日期的 CUDA 示例补造发布时间；没有把 GitHub 2015 年从 Google Code 自动导入的仓库创建时间当成 2014 年首次发布；没有把 Google／Dessa 的所有机构产品都写成他的个人成果。因此保留不足，不用无证据的工作、入学或新闻转述补到 30。

下表是接入后实际 `uniqueEventIds` 对应的 20 条事实及来源。原始共用事件可能沿用 Hinton／Ilya 的 ID，这是合并同次创办／收购后的结果，不是遗漏 Alex 参与。

| 日期 | 事实／事件 ID | 主要来源 |
| --- | --- | --- |
| 2007 | Alex Krizhevsky 获多伦多大学学士学位（`alex-toronto-bachelor`） | [来源1](https://www.cs.toronto.edu/dcs/enews/vol1/December_18_2015.html) |
| 2009 | 完成多伦多大学硕士论文（`alex-msc`） | [来源1](https://cave.cs.toronto.edu/kriz/index.html) |
| 2009-04-16 | Krizhevsky撰写CUDA对象分类网络实现报告（`enr-research-alex-cuda-report`） | [来源1](https://www.eecg.utoronto.ca/~moshovos/CUDA08/arx/convnet_report.pdf) |
| 2010 | Ranzato、Krizhevsky与Hinton研究自然图像建模（`enr-research-alex-factored`） | [来源1](https://www.cs.toronto.edu/~hinton/absps/ranzato_aistats2010.pdf)、[来源2](https://www.cs.toronto.edu/~kriz/) |
| 2010 | Krizhevsky公开CIFAR-10卷积深信念网络手稿（`enr-research-alex-conv-dbn`） | [来源1](https://www.cs.toronto.edu/~kriz/conv-cifar10-aug2010.pdf)、[来源2](https://www.cs.toronto.edu/~kriz/) |
| 2010-05-28 | Krizhevsky更新CUDA二维卷积与采样例程（`enr-research-alex-cuda-convolution-update`） | [来源1](https://www.cs.toronto.edu/~kriz/) |
| 2011 | Krizhevsky等发表《Transforming Auto-encoders》（`enr-research-alex-transform`） | [来源1](https://www.cs.toronto.edu/~hinton/absps/transauto6.pdf)、[来源2](https://www.cs.toronto.edu/~kriz/) |
| 2011 | Krizhevsky与Hinton发表深自编码器图像检索研究（`enr-research-alex-retrieval`） | [来源1](https://www.cs.toronto.edu/~hinton/absps/esann-deep-final.pdf)、[来源2](https://www.cs.toronto.edu/~kriz/) |
| 2011-04-02 | Krizhevsky更新CUDA 3.2局部非共享滤波例程（`enr-research-alex-local-filter-update`） | [来源1](https://www.cs.toronto.edu/~kriz/) |
| 2012 | AlexNet · ImageNet Classification with Deep Convolutional Neural Networks（`alexnet`） | [来源1](https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html) |
| 2012 | 回多伦多联合创办 DNNresearch（`ilya-dnn`） | [来源1](https://www.cs.utoronto.ca/~ilya/)、[来源2](https://www.utoronto.ca/news/google-acquires-u-t-neural-networks-company) |
| 2012-07-03 | Dropout · Improving Neural Networks by Preventing Co-adaptation of Feature Detectors（`dropout`） | [来源1](https://arxiv.org/abs/1207.0580) |
| 2012-10-12 | AlexNet 赢得 ImageNet 2012 图像分类竞赛（`alexnet-ilsvrc-win`） | [来源1](https://www.image-net.org/challenges/LSVRC/2012/results.html)、[来源2](https://www.image-net.org/challenges/LSVRC/2012/) |
| 2013-03-12 | DNNresearch 被收购后加入 Google（`hinton-google`） | [来源1](https://www.utoronto.ca/news/google-acquires-u-t-neural-networks-company)、[来源2](https://www.cs.utoronto.ca/~hinton/fullcv2024.pdf) |
| 2014-04-23 | 研究卷积网络并行训练 · One weird trick for parallelizing convolutional neural networks（`enr-research-arxiv-1404-5997`） | [来源1](https://arxiv.org/abs/1404.5997) |
| 2016-03-07 | 研究大规模机器人抓取 · Learning Hand-Eye Coordination for Robotic Grasping with Deep Learning and Large-Scale Data Collection（`enr-research-arxiv-1603-02199`） | [来源1](https://arxiv.org/abs/1603.02199) |
| 2017-09 | 结束在 Google 的研究阶段（`alex-leaves-google`） | [来源1](https://cave.cs.toronto.edu/kriz/index.html) |
| 2018-06-11 | 离开 Google 后担任 Dessa 技术顾问（`alex-dessa`） | [来源1](https://cave.cs.toronto.edu/kriz/index.html)、[来源2](https://medium.com/@dessa_/deeplearni-ng-is-dessa-2cd8f4b0fc4d) |
| 2018-12-07 | 共同发表 ChauffeurNet · ChauffeurNet: Learning to Drive by Imitating the Best and Synthesizing the Worst（`enr-research-arxiv-1812-03079`） | [来源1](https://arxiv.org/abs/1812.03079) |
| 2025-03-20 | 计算机历史博物馆保存并公开2012年AlexNet原始源码（`enr-research-alexnet-source-preserved`） | [来源1](https://computerhistory.org/blog/chm-releases-alexnet-source-code/) |

## 独立结构检查

`node --check data/enrichment/research.mjs` 通过；模块导入及逐项校验通过：443 个 ID 无重复、447 个来源均可引用、日期与精度一致且不晚于截止日、事件类型有效、作者不为空、每条有情绪理由及明确重大决定。日期分布：392 条到日、16 条到月、35 条到年。机构及人物 ID 与当前源档案逐项核对；全站构建与各组跨模块合并／指纹重建由父任务统一执行，避免并行覆盖。
