const $=s=>document.querySelector(s);let side='buy';
document.querySelectorAll('[data-side]').forEach(b=>b.addEventListener('click',()=>{side=b.dataset.side;document.querySelectorAll('[data-side]').forEach(x=>x.classList.toggle('active',x===b));updateEstimate()}));
function updateEstimate(){const amount=Number($('#amount').value);const currency=$('#currency').value;$('#estimate').textContent=amount>0?`${currency} ${amount.toLocaleString()}`:'—'}
$('#amount').addEventListener('input',updateEstimate);$('#currency').addEventListener('change',updateEstimate);
$('#continueOrder').addEventListener('click',()=>{if(!(Number($('#amount').value)>0)){alert('Please enter an amount greater than zero.');return}$('#orderModal').classList.remove('hidden')});
$('#orderForm').addEventListener('submit',e=>{e.preventDefault();$('#orderResult').textContent=`Preview only: ${side.toUpperCase()} ${$('#asset').value} • ${$('#amount').value} ${$('#currency').value}. No order has been submitted. Backend setup is required.`;$('#orderResult').classList.remove('hidden')});
$('#adminOpen').addEventListener('click',()=>$('#adminModal').classList.remove('hidden'));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('.modal').classList.add('hidden')));
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.add('hidden')}));
$('#year').textContent=new Date().getFullYear();