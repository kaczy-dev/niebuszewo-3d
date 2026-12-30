const query=new URLSearchParams(location.search)
if(query.has('classic')||query.has('qa')||location.hash.startsWith('#pokoj=')) import('./main')
else import('./city')
