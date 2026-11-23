// Early-life milestones checked against university records and the subjects' CVs.
// Year-only sources remain year-only; an interval is not expanded into annual events.
const source=(title,url,publisher,access='page')=>({title,url,publisher,access});
export const earlyLifeSources={
  earlyMcGill:source('Bengio co-recipient of A.M. Turing Award — BEng 1986, MSc 1988, PhD 1991','https://www.mcgill.ca/newsroom/channels/news/bengio-co-recipient-am-turing-award-295735','McGill University','index'),
  earlyLeCunESIEE:source('Yann Le Cun — ESIEE Paris promotion 1983','https://www.esiee.fr/actualites/esiee-paris-remet-a-yann-le-cun-le-titre-de-professeur-honoris-causa','ESIEE Paris'),
  earlySuMIT:source('Lisa Su — 2026 Commencement address, entering MIT in fall 1986','https://news.mit.edu/2026/commencement-address-lisa-su-0528','MIT / Lisa Su'),
  earlyLeiWHU:source('雷军：成长的经历和感悟 — 1987 年入学','https://news.whu.edu.cn/info/1008/441517.htm','武汉大学 / 雷军'),
  earlyRobinPKU:source('北京大学 1987 级校友李彦宏','https://news.pku.edu.cn/xwzh/129-189070.htm','北京大学教育基金会'),
  earlyElonQueens:source('Elon Musk — Queen’s undergraduate years, 1989–1991','https://www.queensu.ca/alumnireview/articles/2013-02-01/elon-musk','Queen’s University'),
  earlyDemisCambridge:source('Demis Hassabis — matriculating at Queens’ in 1994','https://www.queens.cam.ac.uk/about-us/news-events/the-future-of-ai-and-scientific-discovery-an-interview-with-sir-demis-hassabis-1994-honorary-fellow-fellow-benefactor/','Queens’ College, Cambridge'),
};

// [id, date, person, short, title, summary, organization, sources]
export const earlyLifeEvents=[
  ['bengio-mcgill-entry','1982','bengio','入读麦吉尔','Yoshua Bengio 入读麦吉尔大学','开始本科求学，随后在麦吉尔继续完成计算机科学硕士与博士阶段。','mcgill',['bengioCV']],
  ['bengio-beng','1986','bengio','获工学学士','Yoshua Bengio 获麦吉尔大学工学学士学位','本科毕业后在同校继续读计算机科学硕士。','mcgill',['earlyMcGill','bengioMcGill']],
  ['bengio-phd-degree','1991','bengio','获计算机博士','Yoshua Bengio 获麦吉尔大学计算机科学博士学位','完成博士学业后赴 MIT 开展博士后研究。','mcgill',['earlyMcGill','bengioDegrees']],
  ['lecun-esiee-degree','1983','lecun','获工程师文凭','Yann LeCun 从 ESIEE Paris 毕业','取得工程师文凭，随后继续研究神经网络与计算机科学。','esiee',['earlyLeCunESIEE']],
  ['lisa-mit-entry','1986','lisa','入读 MIT','苏姿丰入读 MIT','1986 年秋进入 MIT，之后在电气工程领域完成本科、硕士与博士学业。','mit',['earlySuMIT']],
  ['lisa-mit-bachelor','1990','lisa','获电气工程学士','苏姿丰获 MIT 电气工程学士学位','本科毕业后继续在 MIT 攻读电气工程研究生学位。','mit',['lisaMIT']],
  ['lisa-mit-master','1991','lisa','获电气工程硕士','苏姿丰获 MIT 电气工程硕士学位','之后继续开展半导体相关博士研究，1994 年取得博士学位。','mit',['lisaMIT']],
  ['lei-whu-entry','1987','leijun','入读武汉大学','雷军考入武汉大学计算机系','求学期间阅读《硅谷之火》，开始形成创办科技公司的愿望。','whu',['earlyLeiWHU']],
  ['robin-pku-entry','1987','robinli','入读北京大学','李彦宏入读北京大学','在北京大学信息管理相关专业学习，1991 年获得学士学位。','pku',['earlyRobinPKU','robinPKU']],
  ['robin-buffalo-master','1994','robinli','获计算机硕士','李彦宏获布法罗大学计算机科学硕士学位','完成赴美研究生阶段，随后进入信息服务与检索行业工作。','buffalo',['robinBuffalo','robinPKU']],
  ['tang-ustc-entry','1985','tangxiaoou','入读中国科大','汤晓鸥入读中国科学技术大学','从辽宁鞍山一中进入中国科大，开始本科求学。','ustc',['tangUSTC']],
  ['tang-ustc-degree','1990','tangxiaoou','获科大学士','汤晓鸥获中国科学技术大学学士学位','本科毕业后赴美国继续学习，随后在罗切斯特大学取得硕士学位。','ustc',['tangIEEE','tangUSTC']],
  ['tang-rochester-master','1991','tangxiaoou','获罗切斯特硕士','汤晓鸥获罗切斯特大学硕士学位','之后继续在 MIT 攻读博士。','rochester',['tangIEEE']],
  ['tang-mit-phd','1996','tangxiaoou','获 MIT 博士','汤晓鸥获 MIT 博士学位','完成博士阶段，之后从事计算机视觉研究与教学。','mit',['tangIEEE']],
  ['demis-qe-entry','1988','demis','在 QE 就读','Demis Hassabis 开始在伊丽莎白女王学校就读','校方记载其在 1988–1990 年间就读，同时参与国际象棋比赛。','qebarnet',['demisSchool']],
  ['demis-cambridge-entry','1994','demis','入读剑桥','Demis Hassabis 入读剑桥大学','在剑桥大学王后学院学习计算机科学。','cambridge',['earlyDemisCambridge','demisCV']],
  ['demis-cambridge-degree','1997','demis','获剑桥本科','Demis Hassabis 从剑桥大学计算机科学专业毕业','以双一等成绩完成本科学业，随后继续从事电子游戏开发。','cambridge',['demisCV','demisCareer']],
  ['elon-queens-entry','1989','elon','入读女王大学','Elon Musk 入读加拿大女王大学','在安大略省金斯顿开始大学阶段的学习。','queens',['earlyElonQueens']],
  ['jeff-umn-degree','1990','jeff','获明尼苏达学士','Jeff Dean 从明尼苏达大学本科毕业','本科学习计算机科学与经济学，毕业论文研究神经网络。','umn',['jeffUMN','jeffCareer']],
  ['jeff-uw-phd','1996','jeff','获 UW 博士','Jeff Dean 获华盛顿大学计算机科学博士学位','博士阶段研究程序性能分析与编译系统。','washington',['jeffUW']],
  ['andrew-cmu-degree','1997','andrew','从 CMU 毕业','吴恩达从卡内基梅隆大学本科毕业','取得数学与计算机科学、统计学学位，并修读经济学专业。','cmu',['andrewStanford']],
  ['andrew-mit-master','1998','andrew','获 MIT 硕士','吴恩达获 MIT 电气工程与计算机科学硕士学位','硕士论文研究高维无关特征条件下的特征选择。','mit',['andrewStanford']],
  ['andrew-berkeley-phd','2003','andrew','获伯克利博士','吴恩达获伯克利计算机科学博士学位','博士论文研究强化学习中的塑形与策略搜索；学位年份以本人简历及论文为准。','berkeley',['andrewStanford']],
  ['kaiming-tsinghua-degree','2007','kaiming','获清华学士','何恺明从清华大学本科毕业','在清华大学物理系基础科学班完成本科阶段，之后赴香港中文大学读博。','tsinghua',['kaimingBio','kaimingEducation']],
  ['kaiming-cuhk-phd','2011','kaiming','获港中文博士','何恺明获香港中文大学博士学位','博士期间研究计算机视觉，随后加入微软亚洲研究院。','cuhk',['kaimingBio']],
  ['jiansun-xjtu-entry','1993','jiansun','入读西安交大','孙剑考入西安交通大学','在西安交大先后完成本科、硕士和博士学业。','xjtu',['jiansunXJTU']],
  ['jiansun-xjtu-phd','2003','jiansun','获西安交大博士','孙剑从西安交通大学博士毕业','完成在人工智能与机器人研究所的博士研究，之后加入微软亚洲研究院。','xjtu',['jiansunXJTU']],
  ['jared-stanford-entry','2001','jared','入读斯坦福','Jared Kaplan 入读斯坦福大学','本科阶段学习物理与数学。','stanford',['jaredCV']],
  ['jared-stanford-degree','2005','jared','获物理与数学学士','Jared Kaplan 获斯坦福大学物理与数学学士学位','本科毕业后赴哈佛大学攻读物理博士。','stanford',['jaredCV']],
  ['jared-harvard-phd','2009','jared','获哈佛物理博士','Jared Kaplan 获哈佛大学物理博士学位','导师为 Nima Arkani-Hamed，随后在 SLAC 从事博士后研究。','harvard',['jaredCV']],
  ['oriol-cmu-thesis','2006','oriol','赴 CMU 做毕业论文','Oriol Vinyals 赴卡内基梅隆大学完成毕业论文','在加泰罗尼亚理工大学求学后赴美完成毕业论文，此后继续攻读研究生学位。','cmu',['oriolHonorary']],
  ['oriol-berkeley-phd','2013','oriol','完成伯克利博士','Oriol Vinyals 完成伯克利博士阶段','博士论文研究可扩展的深度学习方法与模型。','berkeley',['oriolPhD','oriolHonorary']],
  ['ilya-toronto-bachelor','2005','ilya','获多伦多学士','Ilya Sutskever 获多伦多大学数学学士学位','之后继续在多伦多大学学习计算机科学。','toronto',['ilyaAlumni']],
  ['ilya-toronto-master','2007','ilya','获多伦多硕士','Ilya Sutskever 获多伦多大学计算机科学硕士学位','随后继续在 Geoffrey Hinton 的团队开展博士研究。','toronto',['ilyaAlumni']],
].map(([id,date,lane,short,title,summary,org,sourceIds])=>
  [id,date,lane,'education',short,title,summary,sourceIds,{relatedOrganizations:[org]}]);

// Extend existing intervals only when a source explicitly supplies the start/end.
export const earlyPositionUpdates={
  'lisa/mit':{start:'1986',sourceIds:['earlySuMIT']},
  'leijun/whu':{start:'1987',sourceIds:['earlyLeiWHU']},
  'robinli/pku':{start:'1987',sourceIds:['earlyRobinPKU']},
  'andrew/berkeley':{end:'2003',sourceIds:['andrewStanford']},
};
