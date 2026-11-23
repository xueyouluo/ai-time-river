// Second pass: explicit milestones only, not dates inferred from a normal course length.
const source=(title,url,publisher,access='page')=>({title,url,publisher,access});
export const completionSources={
  reviewIlyaSGS:source('Ilya Sutskever — PhD (2013)','https://www.sgs.utoronto.ca/profile/ilya-sutskever/','University of Toronto, School of Graduate Studies'),
  reviewKarpathyThesis:source('Connecting Images and Natural Language — dissertation, August 2016','https://cs.stanford.edu/people/karpathy/main.pdf','Stanford University / Andrej Karpathy','paper'),
  reviewJiaThesis:source('Learning Semantic Image Representations at a Large Scale — Spring 2014 dissertation','https://www2.eecs.berkeley.edu/Pubs/TechRpts/2014/EECS-2014-93.html','UC Berkeley'),
  reviewJiaTsinghua:source('贾扬清 — 2002 级校友、2006 届本科毕业生','https://www.tsinghua.org.cn/info/1953/13888.htm','清华校友总会'),
  reviewWangDegrees:source('王小川 — 学士 2000、硕士 2003、EMBA 2010','https://www.cs.tsinghua.edu.cn/fujian/AlumniExpress0010.pdf','清华大学计算机系','page'),
  reviewZhouDegrees:source('Jingren Zhou MS 2001, PhD 2004','https://www.engineering.columbia.edu/about/news/what-we-miss-when-we-talk-about-ai','Columbia Engineering'),
  reviewShaneUSI:source('Shane Legg — undergraduate studies and PhD awarded in 2008','https://www.usi.ch/en/feeds/28245','Università della Svizzera italiana'),
  reviewShaneThesis:source('Machine Super Intelligence — doctoral thesis, June 2008','https://sonar.ch/documents/317954/files/2008INFO002.pdf','USI / Shane Legg','paper'),
  reviewGregCampus:source('Greg Brockman — contribution to MIT campus software in December 2009','https://scripts.mit.edu/~scripts/trac/trac.fcgi/changeset/1396','MIT Scripts'),
  reviewQuocDegrees:source('Quoc Le — Stanford PhD and ANU software engineering degree','https://fulbright.edu.vn/our-team/le-viet-quoc','Fulbright University Vietnam'),
  reviewAlexDegree:source('Toronto computer science alumni — Alex Krizhevsky HBSc 2007','https://www.cs.toronto.edu/dcs/enews/vol1/December_18_2015.html','University of Toronto'),
  reviewSchulmanBS:source('John Schulman — Caltech physics degree, 2010','https://rll.berkeley.edu/SBRS2013/bios.html','UC Berkeley Robot Learning Lab'),
  reviewIanAlumni:source('Ian Goodfellow — 2014 alumnus in the 2015 Rector’s Report','https://secretariatgeneral.umontreal.ca/public/secretariatgeneral/documents/doc_officiels/documents-institutionnels/rapport-annuel/Rapport-du-Recteur-2015-Fr.pdf','Université de Montréal'),
  reviewDeepMindBirths:source('DeepMind Technologies — former directors’ birth month and year','https://find-and-update.company-information.service.gov.uk/company/07386350/officers','UK Companies House'),
  reviewGomezBirth:source('Aidan Gomez — Cohere UK director, born July 1996','https://find-and-update.company-information.service.gov.uk/officers/1D4kYu2vl7cyI0HvPQfvFhKp5Hs/appointments','UK Companies House'),
  reviewRobinBirth:source('改革开放杰出贡献拟表彰对象公示 — 李彦宏出生年月','https://hbmj.gov.cn/a/6383.html','中国民主建国会湖北省委员会'),
  reviewZhangBirth:source('2016 全国大众创业万众创新活动周展览手册 — 张一鸣','https://fgw.beijing.gov.cn/fzggzl/2022schdz/scdag/zxgl/202206/P020220610561461485613.pdf','北京市发展和改革委员会'),
};

export const completionOrganizations=[
  {id:'usi',name:'瑞士意大利语区大学',label:'USI',series:4},
  {id:'waikato',name:'怀卡托大学',label:'怀卡托',series:4},
];

// [id, date, person, short, title, summary, school, sources]
const education=[
  ['hinton-cambridge-entry','1967','hinton','入读剑桥','Geoffrey Hinton 入读剑桥大学','在剑桥学习实验心理学，1970 年取得学士学位。','cambridge',['hintonCV']],
  ['hinton-cambridge-degree','1970','hinton','获剑桥学士','Geoffrey Hinton 获剑桥大学实验心理学学士学位','此后转向人工智能领域研究。','cambridge',['hintonCV']],
  ['hinton-edinburgh-entry','1972','hinton','入读爱丁堡','Geoffrey Hinton 开始在爱丁堡大学攻读人工智能博士','本人简历列出 1972–1975 年的博士研究阶段，并注明学位于 1978 年授予。','edinburgh',['hintonCV']],
  ['hinton-edinburgh-degree','1978','hinton','获人工智能博士','Geoffrey Hinton 获爱丁堡大学人工智能博士学位','学位授予年份与主要博士研究阶段结束年份不同。','edinburgh',['hintonCV']],
  ['altman-school-degree','2003','altman','中学毕业','Sam Altman 从约翰·伯勒斯学校毕业','校方将其列为 2003 届校友。','burroughs',['altmanSchool']],
  ['karpathy-toronto-degree','2009','karpathy','获多伦多学士','Andrej Karpathy 从多伦多大学本科毕业','本科主修计算机科学和物理，辅修数学，之后赴 UBC 读硕士。','toronto',['karpathy']],
  ['karpathy-ubc-degree','2011','karpathy','完成 UBC 硕士','Andrej Karpathy 完成不列颠哥伦比亚大学硕士阶段','研究物理仿真环境中的控制学习，之后在斯坦福开展博士研究。','ubc',['karpathy']],
  ['karpathy-thesis','2016-08','karpathy','提交博士论文','Andrej Karpathy 提交斯坦福博士论文','论文《Connecting Images and Natural Language》封面注明 2016 年 8 月；个人主页的 2011–2015 年区间描述主要研究阶段。','stanford',['reviewKarpathyThesis','karpathy']],
  ['feifei-princeton-entry','1995','feifei','入读普林斯顿','李飞飞入读普林斯顿大学物理专业','本科阶段延续至 1999 年，之后转向视觉与机器学习研究。','princeton',['feifeiCV']],
  ['feifei-caltech-master','2003','feifei','获电气工程硕士','李飞飞获加州理工学院电气工程硕士学位','采用斯坦福公开的 2020 年版本人简历所列学位年份；同时继续开展博士研究。','caltech',['feifeiCV']],
  ['jia-tsinghua-entry','2002','jia','入读清华','贾扬清考入清华大学自动化系','随后在清华先后完成本科和硕士阶段。','tsinghua',['reviewJiaTsinghua']],
  ['jia-tsinghua-bachelor','2006','jia','获清华学士','贾扬清从清华大学本科毕业','校友资料将其列为 2006 届优秀本科毕业生。','tsinghua',['reviewJiaTsinghua']],
  ['wang-bachelor-degree','2000','wang','获清华学士','王小川获清华大学计算机科学与技术学士学位','同年进入清华计算机系高性能所读硕士。','tsinghua',['reviewWangDegrees','wang']],
  ['wang-master-degree','2003','wang','获清华硕士','王小川获清华大学计算机科学与技术硕士学位','以清华计算机系系友刊物列出的学位年份为准。','tsinghua',['reviewWangDegrees']],
  ['wang-emba-degree','2010','wang','获清华 EMBA','王小川获清华大学 EMBA 学位','在从事互联网与搜索业务期间完成经管学院的 EMBA 阶段。','tsinghua',['reviewWangDegrees']],
  ['yang-tsinghua-degree','2015','yang','获清华学士','杨植麟获清华大学学士学位','本科导师为唐杰，之后赴卡内基梅隆大学读博。','tsinghua',['yang']],
  ['alex-toronto-bachelor','2007','alex','获多伦多学士','Alex Krizhevsky 获多伦多大学学士学位','之后继续在多伦多大学攻读硕士，并参与视觉与神经网络研究。','toronto',['reviewAlexDegree']],
  ['jiadeng-tsinghua-degree','2006','jiadeng','获清华工学学士','Jia Deng 获清华大学计算机科学工学学士学位','学位和年份来自本人公开简历。','tsinghua',['jiaDengCV']],
  ['jiadeng-princeton-master','2008','jiadeng','获普林斯顿硕士','Jia Deng 获普林斯顿大学计算机科学硕士学位','之后继续博士阶段并参与创建 ImageNet。','princeton',['jiaDengCV']],
  ['karen-oxford-thesis','2013','karen','完成牛津博士论文','Karen Simonyan 完成牛津大学博士论文','论文题为《Large-Scale Learning of Discriminative Image Representations》，本人研究主页列为 2013 年。','oxford',['karenOxford']],
  ['xiangyu-xjtu-bachelor','2012','xiangyu','获西安交大学士','张祥雨获西安交通大学软件工程学士学位','本科毕业后继续攻读控制科学与工程博士。','xjtu',['xiangyuXJTU2023']],
  ['xiangyu-xjtu-phd','2017','xiangyu','获西安交大博士','张祥雨获西安交通大学控制科学与工程博士学位','校友资料明确列出 2012 年本科和 2017 年博士学位。','xjtu',['xiangyuXJTU2023']],
  ['shaoqing-ustc-entry','2007-09','shaoqing','入读中国科大','任少卿入读中国科学技术大学信息安全专业','学校本人主页列出本科学习起止年月。','ustc',['shaoqingUSTC']],
  ['shaoqing-ustc-bachelor','2011-06','shaoqing','获中国科大学士','任少卿获中国科学技术大学信息安全学士学位','本科阶段为 2007 年 9 月至 2011 年 6 月。','ustc',['shaoqingUSTC']],
  ['shaoqing-ustc-phd-entry','2011-09','shaoqing','进入联合培养博士','任少卿开始中国科大与微软亚研联合培养博士阶段','研究电子科学与技术，博士阶段延续至 2016 年 6 月。','ustc',['shaoqingUSTC']],
  ['shaoqing-ustc-phd-degree','2016-06','shaoqing','获工学博士','任少卿完成中国科大与微软亚研联合培养博士阶段','获得电子科学与技术工学博士学位，参与 Faster R-CNN 与 ResNet 研究。','ustc',['shaoqingUSTC']],
  ['ashish-bit-entry','1998','ashish','入读 BIT Mesra','Ashish Vaswani 入读 BIT Mesra','在梅斯拉校区学习计算机科学与工程。','bitmesra',['ashishBIT']],
  ['ashish-bit-degree','2002','ashish','获工程学士','Ashish Vaswani 完成 BIT Mesra 计算机科学与工程本科','学校校友名录列出 1998–2002 年的本科阶段。','bitmesra',['ashishBIT']],
  ['ashish-usc-entry','2004','ashish','入读 USC 博士','Ashish Vaswani 赴南加州大学攻读计算机博士','在 David Chiang 等人的指导下研究自然语言处理。','usc',['ashishUSC']],
  ['ashish-usc-phd','2014','ashish','获 USC 博士','Ashish Vaswani 获南加州大学计算机科学博士学位','校方回顾 Transformer 工作时将其列为 2014 届博士校友。','usc',['ashishUSC']],
  ['noam-duke-prize','1998','noam','获本科数学奖','Noam Shazeer 获杜克大学本科数学奖','校方数学系刊物记录其获 Julia Dale Prize 二等奖，并将其列为 1998 届学生；不据此补造入学月份。','duke',['noamDuke']],
  ['jakob-tuberlin-master','2007','jakob','获柏林工大硕士','Jakob Uszkoreit 获柏林工业大学计算机科学与数学硕士学位','学位年份来自计算机史作者对其家庭与学术经历的记述。','tuberlin',['jakobDegree']],
  ['gomez-toronto-degree','2018','gomez','获多伦多学士','Aidan Gomez 从多伦多大学本科毕业','在多伦多学习计算机科学和数学，本科期间参与 Transformer 研究。','toronto',['gomezEducation','gomezOxford']],
  ['gomez-oxford-entry','2018','gomez','开始牛津博士研究','Aidan Gomez 开始在牛津大学开展博士研究','OATML 研究组列出的博士阶段为 2018–2023 年，未将组内阶段结束直接写成学位授予。','oxford',['gomezEducation','gomezOxford']],
  ['devlin-umd-master','2009','devlin','获 UMD 硕士','Jacob Devlin 获马里兰大学计算机科学硕士学位','学校校友刊物记载其为 2009 届计算机科学硕士，导师为 Bonnie Dorr。','umd',['devlinUMD']],
  ['greg-mit-project','2009-12','greg','参与 MIT 校园软件','Greg Brockman 在 MIT 参与校园软件项目','MIT 的公开开发记录保留了其在 2009 年 12 月的软件贡献；这条记录不代表学位授予。','mit',['reviewGregCampus']],
  ['shane-waikato-degree','1996','shane','完成怀卡托本科','Shane Legg 完成怀卡托大学本科阶段','USI 的学术活动介绍记载这一年完成本科；硕士论文另按本人目录记录为 1997 年。','waikato',['reviewShaneUSI']],
  ['shane-usi-phd','2008','shane','获 USI 博士','Shane Legg 获瑞士意大利语区大学博士学位','博士论文为《Machine Super Intelligence》，由信息学院授予学位。','usi',['reviewShaneUSI','reviewShaneThesis']],
  ['zhou-columbia-master','2001','zhoujingren','获哥大硕士','周靖人获哥伦比亚大学硕士学位','学校工程学院校友资料列为 MS 2001。','columbia',['reviewZhouDegrees']],
  ['zhou-columbia-phd','2004','zhoujingren','获哥大博士','周靖人获哥伦比亚大学计算机科学博士学位','学校工程学院校友资料列为 PhD 2004；本人主页确认其研究领域为计算机科学。','columbia',['reviewZhouDegrees','zhouBio']],
  ['xie-sjtu-degree','2013-06','xiesaining','获交大学士','谢赛宁获上海交通大学计算机科学学士学位','本科就读于计算机 ACM 班，毕业年月来自早期本人简历。','sjtu',['xieCV']],
  ['xie-ucsd-phd','2018','xiesaining','完成 UCSD 博士','谢赛宁在加州大学圣迭戈分校完成博士阶段','博士研究方向为计算机视觉；早期曾在 UCLA 随朱卓文开始研究，不能将 UCLA 的入学记录当作最终授予学校。','ucsd',['xiePhD','xieCMU']],
  ['mu-sjtu-bachelor','2008-06','limu','获交大学士','李沐获上海交通大学计算机科学与工程学士学位','就读 ACM 班，本科阶段为 2004 年 9 月至 2008 年 6 月。','sjtu',['liEarlyCV']],
  ['mu-sjtu-master-entry','2008-09','limu','开始交大硕士阶段','李沐开始在上海交通大学攻读计算机科学与工程硕士','早期简历记载自 2008 年 9 月起在读；未从在读资料推断学位授予年份。','sjtu',['liEarlyCV']],
  ['leili-sjtu-bachelor','2006-06','leili','获交大学士','李磊获上海交通大学计算机科学学士学位','本科为 ACM 荣誉班，之后赴卡内基梅隆大学继续研究。','sjtu',['leiliCV']],
  ['silver-cambridge-ma','2000','dsilver','获剑桥 MA','David Silver 获剑桥大学 MA 学位','UCL 公开学位列表单列 Cambridge MA 2000；不据此推断另有三年的授课型硕士学习。','cambridge',['silverUCL']],
  ['jumper-cambridge-mphil','2008','jumper','获剑桥 MPhil','John Jumper 获剑桥大学理论凝聚态物理 MPhil 学位','在卡文迪许实验室开展研究，之后进入 D. E. Shaw 从事蛋白质计算模拟。','cambridge',['jumperCV']],
  ['yao-physics-tsinghua-degree','2019','yaoshunyu-deepmind','获清华物理学士','姚顺宇获清华大学物理学士学位','在基础科学实验班研究非厄米系统，随后赴斯坦福攻读理论物理博士。','tsinghua',['yaoPhysCV']],
  ['zhang-nankai-degree','2005','zhangyiming','从南开毕业','张一鸣从南开大学毕业','在南开完成软件工程相关本科学业；校方收录的 2016 年本人演讲回顾了 2001 年入学和毕业 11 年的经历。','nankai',['zhangNankai','zhangCaixin']],
  ['schulman-caltech-degree','2010','schulman','获物理学士','John Schulman 获加州理工学院物理学学士学位','伯克利机器人学习实验室的 2013 年本人简介明确列出 2010 年本科毕业。','caltech',['reviewSchulmanBS']],
  ['ian-udem-phd','2014','ian','完成蒙特利尔博士','Ian Goodfellow 完成蒙特利尔大学博士阶段','校方 2015 年年报将其列为计算机科学与运筹学 2014 届毕业生，之后加入 Google；论文在部分校方目录中的归档年份另列为 2015 年。','udem',['reviewIanAlumni','ianMila']],
  ['dario-hertz-fellow','2007','dario','获 Hertz 奖学金','Dario Amodei 获 Hertz 博士奖学金','Hertz Foundation 将其列为 2007 届奖学金获得者，资助其博士阶段研究。','princeton',['darioHertz']],
];
export const completionEvents=education.map(([id,date,lane,short,title,summary,org,sourceIds])=>
  [id,date,lane,'education',short,title,summary,sourceIds,{relatedOrganizations:[org]}]);
completionEvents.push(
  ['shane-birth','1973-11','shane','life','出生','Shane Legg 出生','英国公司登记资料记录这位 DeepMind 联合创办人的出生年月。',['reviewDeepMindBirths']],
  ['mustafa-birth','1984-08','mustafa','life','出生','Mustafa Suleyman 出生','采用 DeepMind Technologies 董事档案中的出生年月，排除同名的其他公司董事。',['reviewDeepMindBirths']],
  ['gomez-birth','1996-07','gomez','life','出生','Aidan Gomez 出生','采用 Cohere UK 董事档案中公开的出生年月。',['reviewGomezBirth']],
  ['robin-birth','1968-11','robinli','life','出生','李彦宏出生','官方改革开放杰出贡献拟表彰对象公示记录其出生年月。',['reviewRobinBirth']],
  ['zhangyiming-birth','1983','zhangyiming','life','出生','张一鸣出生','全国双创活动周展览手册的参展企业简介记载其出生年份。',['reviewZhangBirth']],
);

export const completionEventUpdates={
  'ilya-phd':{date:'2013',title:'Ilya Sutskever 获多伦多大学计算机科学博士学位',summary:'博士论文封面与多伦多大学研究生院学位档案均标为 2013 年；部分校友报道写作 2012 年，采用学位档案和原始论文。',sourceIds:['reviewIlyaSGS','ilyaPhd'],relatedOrganizations:['toronto']},
  'jia-phd':{date:'2014',title:'贾扬清完成伯克利博士论文',short:'完成博士论文',summary:'伯克利原始论文档案与封面标为 2014 年春季；本人演讲所述 2009–2013 年主要研究阶段不等同于论文归档或学位年份。',sourceIds:['reviewJiaThesis'],relatedOrganizations:['berkeley']},
};

export const completionChangeUpdates={
  'ilya-stanford':{title:'赴斯坦福开展短期研究',summary:'校友履历将吴恩达团队的这段短期研究记于 2012 年；多伦多正式博士学位档案为 2013 年，区分研究经历和学位日期。',sourceIds:['reviewIlyaSGS']},
  'ilya-dnn':{summary:'结束斯坦福短期研究，回到多伦多与 Hinton、Krizhevsky 联合创业。',sourceIds:['reviewIlyaSGS']},
};

export const completionPositionUpdates=[
  {person:'feifei',org:'caltech',roleIncludes:'硕士',changes:{start:'2001',end:'2003',sourceIds:['feifeiCV'],role:'攻读电气工程硕士；采用 2020 年版本人简历所列 2001–2003 年阶段，与博士研究重叠。'}},
  {person:'karpathy',org:'stanford',changes:{end:'2016-08',sourceIds:['reviewKarpathyThesis'],role:'2011–2015 年为个人主页所列主要博士研究阶段；博士论文于 2016 年 8 月提交。'}},
  {person:'ilya',org:'toronto',changes:{end:'2013',sourceIds:['reviewIlyaSGS','ilyaPhd'],role:'完成数学本科、计算机科学硕士和博士学位；博士年份采用研究生院及原始论文的 2013 年。'}},
  {person:'ilya',org:'stanford',changes:{sourceIds:['ilyaAlumni','ilyaBio'],role:'2012 年的公开履历记录有吴恩达团队短期研究经历；与多伦多正式博士学位的 2013 年记录并列保留，不据此倒推毕业日。'}},
  {person:'jia',org:'berkeley',changes:{end:'2014',sourceIds:['reviewJiaThesis'],role:'攻读计算机博士，开展机器学习与视觉研究；博士论文校方档案为 2014 年。'}},
  {person:'wang',org:'tsinghua',roleIncludes:'硕士',changes:{end:'2003',sourceIds:['reviewWangDegrees'],role:'2000 年进入计算机系高性能所攻读硕士，2003 年获工学硕士学位。'}},
  {person:'jared',org:'stanford',changes:{role:'攻读物理与数学本科。',sourceIds:['jaredCV']}},
];

// The available university biographies confirm the degree, not a 2007 date.
export const completionExcludedPositions=[{person:'quoc',org:'anu'}];

export const completionPositions=[
  {person:'zhoujingren',org:'columbia',start:'2001',end:'2001',role:'获得哥伦比亚大学硕士学位。',sourceIds:['reviewZhouDegrees']},
  {person:'zhoujingren',org:'columbia',start:'2004',end:'2004',role:'获得哥伦比亚大学计算机科学博士学位。',sourceIds:['reviewZhouDegrees','zhouBio']},
  {person:'shane',org:'waikato',start:'1996',end:'1996',role:'完成怀卡托大学本科阶段。',sourceIds:['reviewShaneUSI']},
  {person:'shane',org:'usi',start:'2008',end:'2008',role:'获得信息学院博士学位，论文为 Machine Super Intelligence。',sourceIds:['reviewShaneUSI','reviewShaneThesis']},
];

// Facts without a reliable date belong in profiles, not invented timeline positions.
export const completionEducationNotes={
  quoc:[{text:'在澳大利亚国立大学获得软件工程本科学位，在斯坦福大学获得计算机科学博士学位；本轮核对的学校简介未列授予年份。',sourceIds:['reviewQuocDegrees','quocBio']}],
  zhoujingren:[{text:'本人主页记载在中国科学技术大学取得本科学位，尚未核实授予年份；哥伦比亚大学的硕士与博士年份已另列。',sourceIds:['zhouBio','reviewZhouDegrees']}],
  greg:[{text:'曾在哈佛大学和 MIT 学习，随后离校加入 Stripe；本人回顾没有将这些学习经历记作已获学位。',sourceIds:['gregPath','gregInterview']}],
};
