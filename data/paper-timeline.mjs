export const paperTimeline={
  // Field-wide milestones can illustrate a career even for a later coauthor.
  landmarks:[
    'adaptive-moe','lstm','imagenet','alexnet','dropout','distbelief','bahdanau','gan','vgg','jia-googlenet',
    'faster-rcnn','resnet','alphago-paper','enr-research-arxiv-1607-06450',
    'google-gnmt','transformer','moe','alphazero-paper','bert','scaling-laws','gpt3','vit',
    'clip-paper','alphafold2-paper','instructgpt','chinchilla','whisper-paper',
  ],
  // Verified against the primary publication already linked on each event.
  // These records have an excerpt or no structured bibliography.
  verifiedLeads:{
    'jia-caffe':['jia'], // arXiv:1408.5093, first author
    'dario-deepspeech2':['dario'], // arXiv:1512.02595, first author
    'mxnet-paper':['limu'], // arXiv:1512.01274, second author
    'luofuli-veco':['luofuli'], // ACL 2021, first author
    'flan-paper':['jasonwei'], // arXiv:2109.01652, first author
  },
};
