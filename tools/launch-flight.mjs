import next from 'next';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';

const hostname = '127.0.0.1';
const app = next({dev:false, hostname});
await app.prepare();
const server=createServer(app.getRequestHandler());
server.listen(0,hostname,()=>{
  const url='http://'+hostname+':'+server.address().port;
  console.log('Open '+url+' and choose Fly with me. Press Control-C to exit.');
  if(process.platform==='darwin') execFile('open',[url],error=>{
    if(error) console.log('Open the link above in your browser.');
  });
});
