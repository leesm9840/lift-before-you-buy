const z=require('zlib'),fs=require('fs');const {extract}=require('../lib/extract');
const A=z.gunzipSync(fs.readFileSync('/mnt/user-data/uploads/Downloads/genrank-gap/.cache/_spec_answers.jsonl.gz')).toString().trim().split('\n').map(JSON.parse);
const X=A.flatMap(extract);console.log(A.length,'answers →',X.length,'pairs',new Set(X.map(x=>x.product)).size,'names');
for(const x of X)console.log(`${x.kg}${x.kg2?'~'+x.kg2:''}\t${x.product} [${x.brand}] {${x.q.slice(0,26)}} ${x.quote.slice(0,95)}`);
