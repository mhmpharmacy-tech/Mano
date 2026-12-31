import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {Writable} from 'node:stream';
import {makeOwnerCredentials,ownerBase32,ownerIdentity,writeOwnerCredentials} from './owner-credentials.mjs';

async function main(){
 const args=process.argv.slice(2);
 if(!process.stdin.isTTY||!process.stdout.isTTY||![1,2].includes(args.length)||(args.length===2&&args[1]!=='--rotate'))throw Error('Run only in your own private interactive terminal: node owner-setup.mjs /absolute/private/credentials.json [--rotate]');
 let muted=false;
 const output=new Writable({write(chunk,_encoding,done){if(!muted)process.stdout.write(chunk);done();}});
 output.isTTY=true;output.columns=process.stdout.columns;
 const rl=createInterface({input:process.stdin,output,terminal:true,historySize:0});
 async function secret(prompt){
  process.stdout.write(prompt);muted=true;
  try{return await rl.question('');}finally{muted=false;process.stdout.write('\n');}
 }
 try{
  const username=(await rl.question('Owner username [admin]: ')).trim()||'admin';
  const displayName=(await rl.question('Owner display name: ')).trim();
  ownerIdentity(username,displayName);
  const pw=await secret('Choose unique password (15+ characters): ');
  const confirmation=await secret('Repeat password: ');
  if(pw!==confirmation)throw Error('Passwords do not match');
  const key=randomBytes(20);
  // Only print the authenticator enrollment secret in the owner's private TTY.
  // Never run interactively in logs or a shared browsing session.
  process.stdout.write('Add TOTP account MANO Kid Owner to your authenticator. Secret (private): '+ownerBase32(key)+'\n');
  const code=(await secret('Enter authenticator code to confirm enrollment: ')).trim();
  const record=await makeOwnerCredentials({username,displayName,password:pw,secret:key,code});
  writeOwnerCredentials(args[0],record,{rotate:args[1]==='--rotate'});
  process.stdout.write('Owner credentials stored privately. Restart only the isolated owner gateway.\n');
 }finally{rl.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
