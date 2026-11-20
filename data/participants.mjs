const participant = (name,role,person) => ({name,role,...(person?{person}:{})});
const founders = names => names.map(([name,person])=>participant(name,'联合创办人',person));
const openaiSam=participant('Sam Altman','共同主席','altman');
const openaiIlya=participant('Ilya Sutskever','创始成员、研究负责人','ilya');
const openaiKarpathy=participant('Andrej Karpathy','创始成员','karpathy');
const deepmind=founders([['Demis Hassabis','demis'],['Shane Legg','shane'],['Mustafa Suleyman','mustafa']]);
const anthropic=founders([['Dario Amodei','dario'],['Daniela Amodei','daniela'],['Tom Brown','tombrown'],
  ['Jack Clark'],['Jared Kaplan','jared'],['Sam McCandlish'],['Chris Olah']]);
const ssi=founders([['Ilya Sutskever','ilya'],['Daniel Gross'],['Daniel Levy']]);
const dnnsearch=founders([['Geoffrey Hinton','hinton'],['Alex Krizhevsky','alex'],['Ilya Sutskever','ilya']]);
const physics=[participant('John J. Hopfield','共同获奖'),participant('Geoffrey Hinton','共同获奖','hinton')];
const chemistry=[participant('David Baker','蛋白质设计'),participant('Demis Hassabis','蛋白质结构预测','demis'),
  participant('John Jumper','蛋白质结构预测','jumper')];
const turing=[participant('Geoffrey Hinton','共同获奖','hinton'),participant('Yann LeCun','共同获奖','lecun'),
  participant('Yoshua Bengio','共同获奖','bengio')];

export const eventParticipants = {
  'alexnet-ilsvrc-win':[
    participant('Alex Krizhevsky','参赛团队、论文第一作者','alex'),
    participant('Ilya Sutskever','参赛团队、论文共同作者','ilya'),
    participant('Geoffrey Hinton','参赛团队、论文共同作者','hinton'),
  ],
  'openai-start':[
    openaiSam,participant('Elon Musk','共同主席','elon'),openaiIlya,participant('Greg Brockman','创始成员、CTO','greg'),
    participant('Trevor Blackwell','创始成员'),participant('Vicki Cheung','创始成员'),openaiKarpathy,
    participant('Durk Kingma','创始成员'),participant('John Schulman','创始成员','schulman'),
    participant('Pamela Vagata','创始成员'),participant('Wojciech Zaremba','创始成员'),
    participant('Pieter Abbeel','顾问'),participant('Yoshua Bengio','顾问','bengio'),
    participant('Alan Kay','顾问'),participant('Sergey Levine','顾问'),participant('Vishal Sikka','顾问'),
  ],
  'altman-openai':[openaiSam],
  'ilya-openai':[openaiIlya],
  'karpathy-openai':[openaiKarpathy],
  'deepmind-start':deepmind,
  'demis-start':deepmind,
  'anthropic-start':anthropic,
  'dario-anthropic':anthropic,
  'daniela-anthropic':anthropic,
  ssi,
  'ilya-ssi':ssi,
  'hinton-dnnresearch':dnnsearch,
  'alex-dnn':dnnsearch,
  'ilya-dnn':dnnsearch,
  'hinton-google':dnnsearch,
  'alex-google':dnnsearch,
  'ilya-google':dnnsearch,
  'andrew-coursera':founders([['吴恩达 · Andrew Ng','andrew'],['Daphne Koller']]),
  'karpathy-phd':[participant('Andrej Karpathy','博士生','karpathy'),participant('李飞飞 · Fei-Fei Li','博士导师','feifei')],
  'yang-phd':[participant('杨植麟 · Zhilin Yang','博士生','yang'),participant('Ruslan Salakhutdinov','博士导师'),participant('William W. Cohen','博士导师')],
  alphago:[participant('李世石','参赛棋手')],
  turing,
  'hinton-turing':turing,
  'lecun-turing':turing,
  'bengio-turing':turing,
  physics,
  'hinton-nobel':physics,
  chemistry,
  'demis-nobel':chemistry,
};
