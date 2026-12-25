const cards=[...document.querySelectorAll('article')],nav=document.querySelector('nav')
for(const name of ['All',...new Set(cards.map(c=>c.dataset.product))]){
 const b=document.createElement('button');b.textContent=name;nav.append(b)
 b.onclick=()=>{for(const card of cards){card.hidden=name!=='All'&&card.dataset.product!==name;if(card.hidden)card.querySelector('video').pause()}
 for(const btn of nav.children)btn.setAttribute('aria-pressed',String(btn===b))}
}
Array.from(nav.children).find(b=>b.textContent===location.hash.slice(1))?.click()
if(!nav.querySelector('[aria-pressed]'))nav.firstChild.click()
document.addEventListener('play',e=>document.querySelectorAll('video').forEach(v=>{if(v!==e.target)v.pause()}),true)
