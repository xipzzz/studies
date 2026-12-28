/* What each animation shows, step by step, and what each company is. Shared by every version. */
const SHOW = {
  sport: { kind: 'Sports car', act: 'Lights on, then a night drive', steps: [[0, 'In the dark'], [0.13, 'Lights on'], [0.33, 'Rolling'], [0.62, 'Night drive']] },
  liftback: { kind: 'Large sedan', act: 'Lights on, then a night drive', steps: [[0, 'In the dark'], [0.13, 'Lights on'], [0.33, 'Rolling'], [0.62, 'Night drive']] },
  sedan: { kind: 'Compact sedan', act: 'Lights on, then a night drive', steps: [[0, 'In the dark'], [0.13, 'Lights on'], [0.33, 'Rolling'], [0.62, 'Night drive']] },
  pickup: { kind: 'Pickup', act: 'Lights on, then a night drive', steps: [[0, 'In the dark'], [0.13, 'Lights on'], [0.33, 'Rolling'], [0.62, 'Night drive']] },
  hand: { kind: 'Robot hand', act: 'Every finger moves on its own', steps: [[0, 'Reaching'], [0.3, 'Counting'], [0.7, 'Closing']] },
  launch: { kind: 'Small launch rocket', act: 'From the pad to the edge of the sky', steps: [[0, 'On the pad'], [0.12, 'Ignition'], [0.3, 'Lift-off'], [0.52, 'Clear of the tower'], [0.78, 'Climbing']] },
  landing: { kind: 'Returning booster', act: 'A booster comes home', steps: [[0, 'Falling back'], [0.22, 'Landing burn'], [0.5, 'Legs open'], [0.72, 'Touchdown'], [0.88, 'Engine off']] },
  satellite: { kind: 'Internet satellite', act: 'Panels open, links connect', steps: [[0, 'Folded'], [0.14, 'Panels opening'], [0.6, 'Full power'], [0.74, 'Light links on']] },
  capsule: { kind: 'Crew capsule', act: 'Docking with a station', steps: [[0, 'Far field'], [0.22, 'Approach'], [0.55, 'Final metres'], [0.76, 'Contact'], [0.9, 'Docked']] },
  globe: { kind: 'Globe of messages', act: 'One post travels everywhere', steps: [[0, 'One post'], [0.25, 'Replies'], [0.55, 'Shares'], [0.8, 'Everywhere at once']] },
  implant: { kind: 'Brain implant', act: 'From parts to signals', steps: [[0, 'Six parts'], [0.18, 'Assembly'], [0.4, 'Threads go in'], [0.8, 'Signals read']] },
  borer: { kind: 'Tunnelling machine', act: 'From the traffic to the rock', steps: [[0, 'Street level'], [0.08, 'Going under'], [0.28, 'Cutting'], [0.6, 'Lining the tunnel']] },
  lattice: { kind: 'Field of points', act: 'From noise to an answer', steps: [[0, 'Noise'], [0.2, 'Finding order'], [0.42, 'Signals pass'], [0.68, 'One shape']] },
};
const stepAt = (n, h) => { const s = SHOW[n]; if (!s) return ''; let r = s.steps[0][1]; s.steps.forEach(([a, b]) => { if (h >= a) r = b; }); return r; };
const COMPANIES = [
  { id: 'tesla', name: 'Tesla', field: 'Sustainable energy', line: 'Electric by design', text: 'Electric vehicles, energy storage, AI and robotics.', stops: [['sport', '2008', 'Roadster, the first car'], ['liftback', '2012', 'Model S'], ['sedan', '2017', 'Model 3'], ['pickup', '2023', 'Cybertruck deliveries'], ['hand', 'Today', 'AI and robotics']] },
  { id: 'spacex', name: 'SpaceX', field: 'Space', line: 'Making life multi-planetary', text: 'Rockets, spacecraft and the Starlink satellite internet network.', stops: [['launch', '2008', 'Falcon 1 reaches orbit'], ['landing', '2015', 'First Falcon 9 booster landing'], ['satellite', '2019', 'Starlink launches begin'], ['capsule', '2020', 'Crew Dragon flies astronauts']] },
  { id: 'x', name: 'X', field: 'Public conversation', line: 'Connected in real time', text: 'The social platform formerly known as Twitter.', stops: [['globe', '2022', 'Twitter purchase completed'], ['globe', '2023', 'Renamed X']] },
  { id: 'neuralink', name: 'Neuralink', field: 'Brain and machine', line: 'A new kind of connection', text: 'Brain-computer interfaces to help people with paralysis control devices with their thoughts.', stops: [['implant', '2016', 'Founded'], ['implant', '2024', 'First human implant']] },
  { id: 'boring', name: 'The Boring Company', field: 'Underground transport', line: 'Another way forward', text: 'Tunnelling and underground transport.', stops: [['borer', '2017', 'Founded'], ['borer', '2021', 'Las Vegas Convention Center Loop opens']] },
  { id: 'xai', name: 'xAI', field: 'Artificial intelligence', line: 'Keep asking questions', text: 'The AI company building the Grok models.', stops: [['lattice', '2023', 'Founded, Grok released'], ['lattice', '2026', 'Acquired by SpaceX']] },
];
const QUOTES = [
  ['When something is important enough, you do it even if the odds are not in your favor.', '60 Minutes, 18 March 2012', 'https://en.wikiquote.org/wiki/Elon_Musk#2012'],
  ['I’d rather be optimistic and wrong than pessimistic and right.', 'Quoted in The Atlantic, 13 July 2012', 'https://en.wikiquote.org/wiki/Elon_Musk#2012'],
  ['...the three I came up with were the internet, the transition to sustainable energy, and making life multi-planetary.', 'BBC News, 10 May 2011', 'https://en.wikiquote.org/wiki/Elon_Musk#2011'],
  ['If nothing else, we are committed to failing in a new way.', '2007 interview about SpaceX', 'https://en.wikiquote.org/wiki/Elon_Musk#2007'],
];
const SOURCES = [['Biography.com', 'https://www.biography.com/business-leaders/elon-musk'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Elon_Musk'], ['Wikiquote', 'https://en.wikiquote.org/wiki/Elon_Musk'], ['Tesla', 'https://www.tesla.com'], ['SpaceX', 'https://www.spacex.com'], ['Neuralink', 'https://neuralink.com'], ['The Boring Company', 'https://www.boringcompany.com']];
