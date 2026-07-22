(()=>{
  const el=document.getElementById('greeting');
  if(!el)return;
  const hour=new Date().getHours();
  const greeting=hour<5?'Hello':hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  el.textContent=`${greeting}!`;
})();
