const type=(id,label,members)=>({id,label,subjects:members.trim().split(/\s+/)});

const people=[
  type('research','研究',`
    hinton lecun bengio ilya karpathy demis dario feifei andrew tangxiaoou jia
    tangjie yang alex jeff quoc ian kaiming shaoqing jiansun ashish noam devlin
    schulman linjunyang luofuli yaoshunyu-tencent yaoshunyu-deepmind yanjunjie
    xiesaining zhaoshengjia jasonwei limu radford tombrown dsilver jumper
    wanghaifeng wuyonghui
  `),
  type('engineering','技术工程',`
    karpathy jia alex jeff noam greg schulman jensen mira lisa linjunyang luofuli
    yaoshunyu-tencent yaoshunyu-deepmind zhaoshengjia limu radford tombrown robinli
    wanghaifeng zhangyiming wuyonghui
  `),
  type('entrepreneurship','创业经营',`
    altman bengio ilya karpathy demis dario feifei andrew tangxiaoou jia tangjie liang
    yang ashish noam greg elon schulman jensen mira lisa linjunyang leijun yanjunjie
    xiesaining limu tombrown dsilver robinli zhangyiming jeff quoc
  `),
];

const institutionTypes=[
  type('university','高校',`
    stanford toronto udem nyu princeton tsinghua cmu ucl mcgill cambridge mit caltech
    paris6 edinburgh esiee ucsd harvard uiuc berkeley ucsc ubc zju cuhk ustc rochester
    ysu oxford washington umn michigan usc xjtu anu upc tuberlin duke umd bitmesra
    queens upenn osu dartmouth auckland polytechnique jhu pku whu columbia seu sjtu
    ucla nus hkust olin uwarsaw alberta vanderbilt uchicago bnu buffalo hit nankai
    beihang ucriverside nju ucsb usi waikato
  `),
  type('school','中小学',`
    chengdu7 lowellsf parsippany wuchuan1 raffles chunhui stjinshan burroughs qebarnet
    zhixin bengbu2 cistercian
  `),
  type('lab','研究机构',`
    deepmind mrc-apu cifar vector nec att msra mila dec idsia inria slac casia
    deshawresearch
  `),
  type('association','学会与基金会',`aisf acm nobel royalsociety lawzero`),
  type('investment','投资与孵化',`aifund yc highflyer`),
  type('company','企业',`
    openai anthropic google alphabet iso meta tesla ssi worldlabs amd ami baidu
    alibaba sensetime zhipu deepseek moonshot baichuan amazon chinaren dnnresearch
    loopt stripe elixir bullfrog lionhead coursera dlai landing lepton nvidia intent
    eureka sohu sogou recurrent microsoft xai mistral bytedance megvii dessa apple
    bbn adept essential characterai inceptive cohere inflection momenta nio zip2
    paypal spacex twitter lsi thinkingmachines leapmotion reos ti ibm freescale
    xiaomi kingsoft tencent minimax boson indico ineffable pragmatik grouper marianas
    idd infoseek toshiba isilk kuxun fanfou 99fang discoveryloop
  `),
];

export function subjectTypesFor(data){
  function visible(types,subjects){
    const available=new Set(subjects.map(subject=>subject.id));
    return types.map(type=>({...type,subjects:type.subjects.filter(id=>available.has(id))}));
  }
  return {people:visible(people,data.people),organizations:visible(institutionTypes,data.groups)};
}
