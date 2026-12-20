import {existsSync,readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
if(!existsSync('android'))cap('add','android');
cap('sync','android');
const main='android/app/src/main/',res=main+'res/';
mkdirSync(res+'drawable-nodpi',{recursive:true});
copyFileSync('www/icon-512.png',res+'drawable-nodpi/skrei.png');
function edit(file,fn){writeFileSync(file,fn(readFileSync(file,'utf8')))}
edit(main+'AndroidManifest.xml',s=>s.replace(/@mipmap\/ic_launcher(?:_round)?/g,'@drawable/skrei').replace('android:allowBackup="true"','android:allowBackup="false"'));
for(const f of readdirSync(res,{recursive:true}))if(f.endsWith('splash.png'))copyFileSync('www/icon-512.png',res+f);
edit(res+'values/styles.xml',s=>s.replace(/<item name="android:background">@drawable\/splash<\/item>/,
 '<item name="windowSplashScreenBackground">#0B1124</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/skrei</item>'));
const code=Number(process.env.SKREI_VERSION_CODE||1);
if(!Number.isSafeInteger(code)||code<1||code>2100000000)throw Error('Ugyldig versjonskode');
edit('android/app/build.gradle',s=>s.replace(/versionCode\s+\d+/,'versionCode '+code).replace(/versionName\s+"[^"]+"/,'versionName "0.1.'+code+'"'));
