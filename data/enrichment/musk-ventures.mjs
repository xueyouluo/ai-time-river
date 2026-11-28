// Bounded source-backed additions reviewed 2026-11-27, cutoff 2026-11-26.
export const sources={
  "enrMuskVentureTeslaBio": {
    "title": "Elon Musk — Tesla原始董事及高管履历",
    "url": "https://ir.tesla.com/corporate/elon-musk",
    "publisher": "Tesla Investor Relations",
    "access": "page"
  },
  "enrMuskVentureCourtFacts": {
    "title": "Tornetta v. Musk — 法院事实认定随Tesla年度材料提交",
    "url": "https://www.sec.gov/Archives/edgar/data/1318605/000110465924053372/tm2412112d4_ars.pdf",
    "publisher": "Delaware Court of Chancery / Tesla SEC提交材料",
    "access": "page"
  },
  "enrMuskVentureTed2017": {
    "title": "Elon Musk: The future we are building—and boring — TED2017",
    "url": "https://www.ted.com/talks/elon_musk_the_future_we_re_building_and_boring",
    "publisher": "TED / Elon Musk本人访谈",
    "access": "page"
  },
  "enrMuskVentureFirstImplantPost": {
    "title": "Elon Musk本人宣布Neuralink首例人体植入，2024-01-29",
    "url": "https://x.com/elonmusk/status/1752098683024220632",
    "publisher": "Elon Musk",
    "access": "index"
  },
  "enrMuskVentureFirstImplantCompany": {
    "title": "PRIME Study Progress Update — Neuralink原始临床进展",
    "url": "https://neuralink.com/updates/prime-study-progress-update/",
    "publisher": "Neuralink",
    "access": "page"
  },
  "enrMuskVentureFisherDeclaration": {
    "title": "Declaration of Joshua Fisher — 2025-02-17, Document24-1, New Mexico v. Musk",
    "url": "https://www.democracydocket.com/wp-content/uploads/2025/02/2025-02-17-Declaration-of-Joshua-Fisher.pdf",
    "publisher": "White House Office of Administration / 联邦法院原始提交文件",
    "access": "page"
  },
  "enrMuskVentureWhiteHouseFarewell": {
    "title": "President Trump participates in a press conference with departing DOGE adviser Elon Musk — 2025-05-30",
    "url": "https://www.whitehouse.gov/gallery/president-trump-participates-in-a-press-conference-with-departing-doge-adviser-elon-musk/",
    "publisher": "The White House",
    "access": "page"
  },
  "enrMuskVentureModel3Interview": {
    "title": "Elon Musk on Model3 production — Gayle King原始工厂访谈，2018-04-13",
    "url": "https://www.cbsnews.com/news/elon-musk-tesla-model-3-problems-interview-today-2018-04-13/",
    "publisher": "CBS News / Elon Musk本人访谈",
    "access": "page"
  },
  "enrMuskVentureIpoRegistration": {
    "title": "Tesla 2010-06-28 S-1/A原始注册文件及签字页",
    "url": "https://ir.tesla.com/_flysystem/s3/sec/000119312510148468/ds1a-gen_0.pdf",
    "publisher": "Tesla / SEC注册文件",
    "access": "page"
  },
  "enrMuskVentureNasdaqIpoBell": {
    "title": "Tesla Motors to Ring NASDAQ Opening Bell — Nasdaq原始活动公告",
    "url": "https://www.globenewswire.com/en/news-release/2010/06/28/423974/6948/en/Tesla-Motors-TSLA-to-Ring-The-NASDAQ-Stock-Market-Opening-Bell.html",
    "publisher": "Nasdaq, Inc.",
    "access": "page"
  },
  "enrMuskVentureModel3Production": {
    "title": "Tesla Q2 2018 Vehicle Production and Deliveries — 2018-07-02",
    "url": "https://ir.tesla.com/press-release/tesla-q2-2018-vehicle-production-and-deliveries",
    "publisher": "Tesla Investor Relations",
    "access": "page"
  },
  "enrMuskVentureModel3SignedUpdate": {
    "title": "Tesla Second Quarter 2018 Update — Musk与Ahuja联署股东信",
    "url": "https://www.sec.gov/Archives/edgar/data/1318605/000156459018018490/tsla-ex991_6.htm",
    "publisher": "Tesla / SEC Exhibit99.1",
    "access": "page"
  }
};

export const events=[
  {"id":"enr-musk-venture-neuralink-founding","date":"2016","precision":"year","lane":"elon","type":"founding","short":"联合创办 Neuralink 探索脑机接口","title":"联合创办 Neuralink 探索脑机接口","summary":"联合创办神经技术公司Neuralink，进入脑机接口创业领域；法院事实认定将该创业阶段记于2016年。","sourceIds":["enrMuskVentureTeslaBio","enrMuskVentureCourtFacts"],"people":["elon"],"emotion":{"polarity":"positive","intensity":2,"reason":"跨入脑机接口的独立创业阶段，与SpaceX、Tesla和xAI创业是不同节点。"},"spotlight":"创办Neuralink"},
  {"id":"enr-musk-venture-boring-founding","date":"2017","precision":"year","lane":"elon","type":"founding","short":"创办 The Boring Company 探索隧道运输","title":"创办 The Boring Company 探索隧道运输","summary":"创办The Boring Company探索地下交通；同年4月在TED本人对谈中介绍洛杉矶隧道计划，试图通过地下多层通道缓解拥堵。","sourceIds":["enrMuskVentureTeslaBio","enrMuskVentureCourtFacts","enrMuskVentureTed2017"],"people":["elon"],"emotion":{"polarity":"positive","intensity":2,"reason":"跨入地下运输基础设施的独立创业阶段；早期构想与公司成立不强行合成某一天。"},"spotlight":"创办隧道运输公司"},
  {"id":"enr-musk-venture-model3-production-hell","date":"2018-04","precision":"month","lane":"elon","type":"work","short":"接手 Model 3 产线并驻厂处理瓶颈","title":"接手 Model 3 产线并驻厂处理瓶颈","summary":"4月13日本人访谈回顾4月初接手产线，讨论自动化问题及驻厂工作。","sourceIds":["enrMuskVentureModel3Interview"],"people":["elon"],"emotion":{"polarity":"negative","intensity":2,"reason":"量产受阻。"},"spotlight":"陷入Model3量产危机","relatedOrganizations":["tesla"]},
  {"id":"enr-musk-venture-model3-production-breakthrough","date":"2018-06","precision":"month","lane":"elon","type":"work","short":"推动 Model 3 周产量突破5,000辆","title":"推动 Model 3 周产量突破5,000辆","summary":"Tesla在6月最后一周产出5,031辆Model 3。Musk与财务负责人联署的季度信回顾团队跨过量产门槛，以及增设GA4总装线缓解瓶颈的措施。","sourceIds":["enrMuskVentureModel3Production","enrMuskVentureModel3SignedUpdate"],"people":["elon"],"emotion":{"polarity":"positive","intensity":2,"reason":"此前本人接手产线的量产危机迎来实际产出转折；依据已发生的产量，不把未来盈利预期写成事实。"},"spotlight":"跨过Model3量产门槛","relatedOrganizations":["tesla"]},
  {"id":"enr-musk-venture-neuralink-first-implant","date":"2024-01-29","precision":"day","lane":"elon","type":"research","short":"公布 Neuralink 首例人体植入进展","title":"公布 Neuralink 首例人体植入进展","summary":"本人公开宣布首位受试者前一天接受Neuralink植入，初步观察到神经信号。公司后续临床进度确认首例人体植入发生于2024年1月。","sourceIds":["enrMuskVentureFirstImplantPost","enrMuskVentureFirstImplantCompany"],"people":["elon"],"emotion":{"polarity":"positive","intensity":2,"reason":"从早期研发进入首例人体研究的明确里程碑；属于临床研究进展，不等于产品已经全面获准上市。"},"spotlight":"公布首例人体植入"},
  {"id":"enr-musk-venture-white-house-role-confirmed","date":"2025-02-17","precision":"day","lane":"elon","type":"work","short":"获正式确认担任总统高级顾问","title":"获正式确认担任总统高级顾问","summary":"白宫向法院提交的声明正式确认其总统高级顾问身份，属于非职业特殊政府雇员；职责为向总统提供建议并传达指示，而非担任US DOGE Service Administrator。","sourceIds":["enrMuskVentureFisherDeclaration"],"people":["elon"],"emotion":{"polarity":"neutral","intensity":0,"reason":"记录公共顾问角色，不对政治立场作正负评价。"},"spotlight":"担任白宫高级顾问"},
  {"id":"enr-musk-venture-white-house-farewell","date":"2025-05-30","precision":"day","lane":"elon","type":"work","short":"出席离任记者会结束短期顾问阶段","title":"出席离任记者会结束短期顾问阶段","summary":"与总统在椭圆形办公室举行离任记者会，结束白宫短期顾问阶段；白宫官方活动记录将其称为即将离任的顾问。","sourceIds":["enrMuskVentureWhiteHouseFarewell","enrMuskVentureFisherDeclaration"],"people":["elon"],"emotion":{"polarity":"neutral","intensity":0,"reason":"短期公共顾问阶段结束，属于角色转换，不自动等同成败。"},"spotlight":"结束白宫顾问阶段"}
];

// Merge relation/source arrays into existing events; preserve their date and stage.
export const eventUpdates={
  "enr-western-tesla-ipo-trading": {
    "people": [
      "elon"
    ],
    "participants": [
      {
        "name": "Elon Musk",
        "person": "elon",
        "role": "IPO注册声明列名签署人（授权代签）"
      }
    ],
    "sourceIds": [
      "enrMuskVentureIpoRegistration",
      "enrMuskVentureNasdaqIpoBell"
    ],
    "emotion": {
      "polarity": "positive",
      "intensity": 2,
      "reason": "公司上市是明确的融资和发展节点；原始注册文件与Nasdaq活动安排支持Musk本人作为发行人代表的实际参与，未仅由CEO头衔推断。"
    },
    "spotlight": "Tesla开始公开交易"
  }
};
