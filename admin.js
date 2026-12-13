(() => {
 const cfg=window.SEMJO_CONFIG||{}, $=s=>document.querySelector(s);
 const ready=!!(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase);
 if(!ready){$("#admin-login").classList.remove("hidden");$("#login-error").textContent="Configure Supabase URL and anon key in config.js first.";return;}
 const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
 const fmt=n=>`${cfg.currency||"RM"} ${Number(n||0).toFixed(2)}`;
 $("#login-form").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error){$("#login-error").textContent=error.message;return;}await loadOrders();});
 async function loadOrders(){
  const {data:{session}}=await db.auth.getSession();
  if(!session){$("#admin-login").classList.remove("hidden");$("#admin-orders").classList.add("hidden");return;}
  $("#admin-login").classList.add("hidden");$("#admin-orders").classList.remove("hidden");$("#admin-message").textContent="Loading orders…";
  const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false});
  if(error){$("#admin-message").textContent="Unable to load orders: "+error.message+" — check that this user is listed in admin_users.";return;}
  $("#order-count").textContent=`${data.length} order(s)`;
  $("#admin-message").textContent=data.length?"Select a status to update an order.":"No orders yet.";
  $("#orders-body").innerHTML=data.map(o=>`<tr><td><b>${esc(o.order_number||o.id)}</b><br><span class="muted">${new Date(o.created_at).toLocaleString()}</span></td><td>${esc(o.customer_name)}<br>${esc(o.email)}<br>${esc(o.phone)}</td><td>${esc(o.requested_date)}</td><td>${esc(o.fulfilment_method)}<br>${esc(o.delivery_address||"Pickup")}</td><td>${fmt(o.total_amount)}</td><td><select data-status="${o.id}">${["pending","confirmed","preparing","ready","completed","cancelled"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td><td><button class="details-button" data-detail="${o.id}">View details</button><div class="order-detail hidden" id="detail-${o.id}">${esc(JSON.stringify({order_for:o.order_for,recipient_name:o.recipient_name,recipient_phone:o.recipient_phone,items:o.items,greeting_card_message:o.greeting_card_message,notes:o.notes},null,2))}</div></td></tr>`).join("");
 }
 function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 $("#orders-body").addEventListener("change",async e=>{const sel=e.target.closest("[data-status]");if(!sel)return;const {error}=await db.from("orders").update({status:sel.value}).eq("id",sel.dataset.status);if(error){alert("Could not update status: "+error.message);await loadOrders();}});
 $("#orders-body").addEventListener("click",e=>{const b=e.target.closest("[data-detail]");if(!b)return;$("#detail-"+b.dataset.detail).classList.toggle("hidden");});
 $("#refresh-orders").onclick=loadOrders;$("#logout").onclick=async()=>{await db.auth.signOut();await loadOrders();};
 db.auth.onAuthStateChange(()=>loadOrders());loadOrders();
})();