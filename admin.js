(() => {
"use strict";
const cfg=window.SEMJO_CONFIG||{},$=s=>document.querySelector(s),currency=cfg.currency||"RM";
const statuses=["pending","confirmed","preparing","ready","completed","cancelled"];
const dbReady=!!(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase);
if(!dbReady){$("#login-error").textContent="Please configure Supabase in config.js.";return}
const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
let orders=[],products=[],activeTab="orders";
const money=n=>`${currency} ${Number(n||0).toFixed(2)}`;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function normalizeItems(raw){let a=raw;if(typeof a==="string"){try{a=JSON.parse(a)}catch(_){return []}}if(!Array.isArray(a))a=a&&typeof a==="object"?[a]:[];return a.map(x=>({name:x.product_name||"Unnamed bouquet",size:x.size||"Standard",qty:Number(x.quantity??1),unit:Number(x.unit_price??0),total:Number(x.line_total??(Number(x.unit_price||0)*Number(x.quantity||1)))}))}
function readableItems(raw){const a=normalizeItems(raw);return a.length?a.map(x=>`${x.name} (${x.size}) x ${x.qty} | ${money(x.unit)} each | Subtotal: ${money(x.total)}`).join("\n"):"No item details"}
function csvCell(v){return `"${String(v??"").replace(/"/g,'""')}"`}
function exportCsv(){if(!orders.length){alert("There are no orders to export.");return}
 const headers=["Order Number","Created At","Customer Name","Email","Phone","Requested Date","Fulfilment Method","Delivery Address","Items","Total Amount","Status","Recipient Name","Recipient Phone","Greeting Card Message","Notes"];
 const rows=orders.map(o=>[o.order_number||o.id,o.created_at?new Date(o.created_at).toLocaleString():"",o.customer_name,o.email,o.phone,o.requested_date,o.fulfilment_method,o.delivery_address||"",readableItems(o.items),money(o.total_amount),o.status,o.recipient_name,o.recipient_phone,o.greeting_card_message,o.notes]);
 const csv="\uFEFF"+[headers,...rows].map(r=>r.map(csvCell).join(",")).join("\r\n"),url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"})),a=document.createElement("a");a.href=url;a.download=`semjo19-orders-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function renderOrders(){
 const q=$("#order-search").value.toLowerCase(),status=$("#status-filter").value;
 const list=orders.filter(o=>(!status||o.status===status)&&(!q||[o.order_number,o.customer_name,o.email,o.phone].some(v=>String(v||"").toLowerCase().includes(q))));
 $("#order-count").textContent=`${list.length} of ${orders.length} order(s)`;
 $("#orders-body").innerHTML=list.length?list.map(o=>`<tr><td><b>${esc(o.order_number||o.id)}</b><br><span class="muted">${o.created_at?new Date(o.created_at).toLocaleString():""}</span></td><td>${esc(o.customer_name)}<br>${esc(o.email)}<br>${esc(o.phone)}</td><td>${esc(o.requested_date)}</td><td>${esc(o.fulfilment_method)}<br>${esc(o.delivery_address||"Self pickup")}</td><td>${money(o.total_amount)}</td><td><select data-order-status="${esc(o.id)}">${statuses.map(s=>`<option value="${s}" ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td><td><button class="details-button" data-order-detail="${esc(o.id)}">View details</button><div class="order-detail hidden" id="detail-${esc(o.id)}"><p><b>Recipient:</b> ${esc(o.recipient_name||"—")} · ${esc(o.recipient_phone||"—")}</p><p><b>Items:</b></p><ul class="admin-items-list">${normalizeItems(o.items).map(x=>`<li>${esc(x.name)} (${esc(x.size)}) × ${x.qty} — ${money(x.total)}</li>`).join("")}</ul><p><b>Card:</b> ${esc(o.greeting_card_message||"—")}</p><p><b>Notes:</b> ${esc(o.notes||"—")}</p></div></td></tr>`).join(""):'<tr><td colspan="7">No matching orders.</td></tr>';
}
function renderProducts(){
 const q=$("#product-search").value.toLowerCase(),visibility=$("#product-visibility").value;
 const list=products.filter(p=>(visibility==="all"||(visibility==="active"&&p.is_active)||(visibility==="inactive"&&!p.is_active))&&(!q||`${p.name} ${p.category}`.toLowerCase().includes(q)));
 $("#product-count-admin").textContent=`${products.length} product(s) · ${products.filter(p=>p.is_active).length} on sale`;
 $("#product-admin-list").innerHTML=list.length?list.map(p=>`<article class="product-admin-card"><img src="${esc(p.image)}" alt="${esc(p.name)}" onerror="this.style.opacity='.25'"><div class="product-admin-content"><span class="status-pill ${p.is_active?"":"off"}">${p.is_active?"On sale":"Hidden"}</span><h3>${esc(p.name)}</h3><p>${esc(p.category)}${p.tag?" · "+esc(p.tag):""}</p><p>${esc(p.description||"")}</p><div class="product-admin-prices">Small ${money(p.prices?.Small)}<br>Medium ${money(p.prices?.Medium)}<br>Large ${money(p.prices?.Large)}</div></div><div class="product-admin-actions"><button class="filter" data-edit="${esc(p.id)}">Edit</button><button class="filter" data-toggle="${esc(p.id)}">${p.is_active?"Hide":"Publish"}</button><button class="text-action" data-delete="${esc(p.id)}">Delete</button></div></article>`).join(""):'<div class="empty-admin">No products found. Add your first bouquet to get started.</div>';
}
async function loadOrders(){const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false});if(error)throw error;orders=data||[];renderOrders()}
async function loadProducts(){const {data,error}=await db.from("products").select("*").order("created_at",{ascending:true});if(error)throw error;products=(data||[]).map(p=>({...p,prices:typeof p.prices==="string"?JSON.parse(p.prices):p.prices||{}}));renderProducts()}
async function refresh(){try{if(activeTab==="orders")await loadOrders();else await loadProducts();$("#admin-message").textContent="Your studio is up to date."}catch(e){$("#admin-message").textContent=`Could not load ${activeTab}: ${e.message}`}}
function showTab(tab){activeTab=tab;document.querySelectorAll(".admin-tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));$("#orders-panel").classList.toggle("hidden",tab!=="orders");$("#products-panel").classList.toggle("hidden",tab!=="products");refresh()}
function openProduct(p){const f=$("#product-form");f.reset();f.elements.id.value=p?.id||"";f.elements.name.value=p?.name||"";f.elements.category.value=p?.category||"";f.elements.tag.value=p?.tag||"";f.elements.description.value=p?.description||"";f.elements.image.value=p?.image||"";f.elements.priceSmall.value=p?.prices?.Small??"";f.elements.priceMedium.value=p?.prices?.Medium??"";f.elements.priceLarge.value=p?.prices?.Large??"";f.elements.is_active.checked=p?p.is_active:true;$("#product-modal-title").textContent=p?"Edit bouquet":"Add a bouquet";$("#product-form-error").textContent="";previewImage(f.elements.image.value);$("#product-modal").classList.remove("hidden")}
function closeProduct(){$("#product-modal").classList.add("hidden")}
function previewImage(url){const img=$("#product-image-preview"),empty=$("#image-preview-empty");if(url){img.src=url;img.classList.remove("hidden");empty.classList.add("hidden")}else{img.removeAttribute("src");img.classList.add("hidden");empty.classList.remove("hidden")}}
$("#login-form").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error){$("#login-error").textContent=error.message;return}await boot()});
async function boot(){const {data:{session}}=await db.auth.getSession();if(!session){$("#admin-login").classList.remove("hidden");$("#admin-workspace").classList.add("hidden");return}$("#admin-login").classList.add("hidden");$("#admin-workspace").classList.remove("hidden");await Promise.all([loadOrders(),loadProducts()]);$("#admin-message").textContent="Signed in. Manage your orders and bouquets here."}
document.querySelectorAll(".admin-tab").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
$("#refresh-current").addEventListener("click",refresh);$("#logout").addEventListener("click",async()=>{await db.auth.signOut();await boot()});
$("#export-orders").addEventListener("click",exportCsv);$("#order-search").addEventListener("input",renderOrders);$("#status-filter").addEventListener("change",renderOrders);
$("#product-search").addEventListener("input",renderProducts);$("#product-visibility").addEventListener("change",renderProducts);
$("#add-product").addEventListener("click",()=>openProduct(null));$("#close-product-modal").addEventListener("click",closeProduct);$("#cancel-product").addEventListener("click",closeProduct);
$("#product-form").elements.image.addEventListener("input",e=>previewImage(e.target.value));
$("#product-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,fd=new FormData(f),id=String(fd.get("id")||"").trim();
 const payload={name:String(fd.get("name")).trim(),category:String(fd.get("category")).trim(),tag:String(fd.get("tag")||"").trim(),description:String(fd.get("description")||"").trim(),image:String(fd.get("image")).trim(),prices:{Small:Number(fd.get("priceSmall")),Medium:Number(fd.get("priceMedium")),Large:Number(fd.get("priceLarge"))},is_active:f.elements.is_active.checked,updated_at:new Date().toISOString()};
 if(!payload.name||!payload.category||!payload.image||Object.values(payload.prices).some(v=>!Number.isFinite(v)||v<0)){ $("#product-form-error").textContent="Please complete the required fields and enter valid prices.";return}
 const btn=$("#save-product");btn.disabled=true;btn.textContent="Saving…";$("#product-form-error").textContent="";
 try{const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);if(result.error)throw result.error;closeProduct();await loadProducts();$("#admin-message").textContent="Product saved successfully."}
 catch(err){$("#product-form-error").textContent=err.message||"Could not save product."}
 finally{btn.disabled=false;btn.textContent="Save product"}
});
$("#product-admin-list").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit]");if(edit){openProduct(products.find(p=>p.id===edit.dataset.edit));return}
 const toggle=e.target.closest("[data-toggle]");if(toggle){const p=products.find(x=>x.id===toggle.dataset.toggle);if(!p)return;const {error}=await db.from("products").update({is_active:!p.is_active,updated_at:new Date().toISOString()}).eq("id",p.id);if(error)alert(error.message);else await loadProducts();return}
 const del=e.target.closest("[data-delete]");if(del){const p=products.find(x=>x.id===del.dataset.delete);if(!p||!confirm(`Delete "${p.name}" permanently? Existing order records will remain unchanged.`))return;const {error}=await db.from("products").delete().eq("id",p.id);if(error)alert(error.message);else await loadProducts()}
});
$("#orders-body").addEventListener("change",async e=>{const el=e.target.closest("[data-order-status]");if(!el)return;const {error}=await db.from("orders").update({status:el.value}).eq("id",el.dataset.orderStatus);if(error){alert(error.message);await loadOrders()}});
$("#orders-body").addEventListener("click",e=>{const b=e.target.closest("[data-order-detail]");if(!b)return;$("#detail-"+CSS.escape(b.dataset.orderDetail))?.classList.toggle("hidden")});
db.auth.onAuthStateChange((_event,session)=>{if(!session){$("#admin-login").classList.remove("hidden");$("#admin-workspace").classList.add("hidden")}});
boot().catch(e=>{$("#admin-message").textContent=e.message});
})();