import {useEffect,useState} from 'react';
import {Download} from 'lucide-react';

interface InstallPrompt extends Event {
  prompt():Promise<unknown>;
  userChoice:Promise<{outcome:'accepted'|'dismissed'}>;
}

export function InstallApp(){
  const [prompt,setPrompt]=useState<InstallPrompt|null>(null);
  const [installed,setInstalled]=useState(()=>matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & {standalone?:boolean}).standalone===true);
  const [help,setHelp]=useState(false);

  useEffect(()=>{
    const offer=(event:Event)=>{event.preventDefault();setPrompt(event as InstallPrompt);};
    const complete=()=>{setInstalled(true);setPrompt(null);setHelp(false);};
    window.addEventListener('beforeinstallprompt',offer);
    window.addEventListener('appinstalled',complete);
    return ()=>{
      window.removeEventListener('beforeinstallprompt',offer);
      window.removeEventListener('appinstalled',complete);
    };
  },[]);

  async function install(){
    if(!prompt){setHelp(open=>!open);return;}
    setPrompt(null);
    try{
      await prompt.prompt();
      if((await prompt.userChoice).outcome==='accepted'){setInstalled(true);setHelp(false);}
    }catch{setHelp(true);}
  }

  if(installed)return null;
  return <div className="pwa-install">
    <button className="secondary compact" aria-label="Pasang aplikasi" aria-expanded={help} onClick={()=>void install()}><Download size={15}/> <span>Pasang</span></button>
    {help&&<div className="properties install-help" role="status">
      <strong>Pasang Vectoria Motion</strong>
      <small>Android atau desktop: buka menu browser dan pilih Pasang aplikasi atau Tambahkan ke layar utama.</small>
      <small>iPhone: buka di Safari, ketuk Bagikan, lalu Tambahkan ke Layar Utama.</small>
    </div>}
  </div>;
}
