// Source: List.txt. "img" is the exact ZIP filename number: "Avatar 0 (n).png"
const mk = list => list.map(([name, no, img]) => ({ name, no, src: `assets/heads/Avatar 0 (${img}).png` }));
const TEAMS = [
  { id: 'A', color: '#1e63d6', ink: '#fff', players: mk([['MARUF',26,9],['OMAR',31,12],['MEJBAH',25,11],['SONJOY',37,7],['IFTY',23,16]]) },
  { id: 'B', color: '#d62f2f', ink: '#fff', players: mk([['SADAF',12,10],['RAJ',21,15],['SAIKAT',45,19],['MUNNA',50,8],['TOFIQ',46,17]]) },
  { id: 'C', color: '#7b3fc4', ink: '#fff', players: mk([['TOWSIF',41,3],['SHAHIN',30,13],['ANAS',47,5],['PARTHA',34,18],['PRANTA',35,2]]) },
  { id: 'D', color: '#f2c230', ink: '#111', players: mk([['SAIF',44,4],['OSAYED',24,20],['SHAWON',51,6],['JAYED',36,1],['AKASH',48,14]]) }
];
