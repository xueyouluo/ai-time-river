const participant = (name,role,person) => ({name,role,...(person?{person}:{})});
const founders = names => names.map(([name,person])=>participant(name,'联合创办人',person));
export const eventParticipants = {
  'alexnet-ilsvrc-win':[
    participant('Alex Krizhevsky','参赛团队、论文第一作者','alex'),
    participant('Ilya Sutskever','参赛团队、论文共同作者','ilya'),
    participant('Geoffrey Hinton','参赛团队、论文共同作者','hinton'),
  ],

  'andrew-coursera':founders([['吴恩达 · Andrew Ng','andrew'],['Daphne Koller']]),
  'karpathy-phd':[participant('Andrej Karpathy','博士生','karpathy'),participant('李飞飞 · Fei-Fei Li','博士导师','feifei')],
  'yang-phd':[participant('杨植麟 · Zhilin Yang','博士生','yang'),participant('Ruslan Salakhutdinov','博士导师'),participant('William W. Cohen','博士导师')],
  alphago:[participant('李世石','参赛棋手')],

};
