(() => {
  "use strict";
  const cfg = window.SEMJO_CONFIG || {};
  const money = n => `${cfg.currency || "RM"} ${Number(n || 0).toFixed(2)}`;
  const $ = s => document.querySelector(s);
  const defaultProducts = [
    {id:"bloom-01",name:"The Sunday Bloom",category:"Just Because",description:"Soft seasonal blooms in a gentle palette.",image:"https://images.unsplash.com/photo-1494972308805-463bc619d34e?auto=format&fit=crop&w=900&q=85",prices:{Small:89,Medium:129,Large:169},tag:"Bestseller",is_active:true},
    {id:"bloom-02",name:"Rosé Daydream",category:"Romantic",description:"A romantic mix of blush and cream tones.",image:"https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=900&q=85",prices:{Small:99,Medium:139,Large:179},tag:"Loved",is_active:true},
    {id:"bloom-03",name:"A Little Sunshine",category:"Birthday",description:"Bright, happy flowers to make their day.",image:"https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=900&q=85",prices:{Small:79,Medium:119,Large:159},tag:"",is_active:true},
    {id:"bloom-04",name:"Blush & Butter",category:"Romantic",description:"A delicate arrangement with warm details.",image:"https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=900&q=85",prices:{Small:109,Medium:149,Large:189},tag:"",is_active:true},
    {id:"bloom-05",name:"Petals for You",category:"Just Because",description:"A sweet little surprise for someone special.",image:"https://images.unsplash.com/photo-1457089328109-e5d9bd499191?auto=format&fit=crop&w=900&q=85",prices:{Small:85,Medium:125,Large:165},tag:"",is_active:true},
    {id:"bloom-06",name:"Golden Hour",category:"Birthday",description:"A warm, cheerful bouquet with a golden glow.",image:"https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=900&q=85",prices:{Small:95,Medium:135,Large:175},tag:"New",is_active:true}
  ];
  let products = defaultProducts.slice();
  let cart = JSON.parse(localStorage.getItem("semjo-cart") || "[]");
  const grid=$("#product-grid"), cartDrawer=$("#cart-drawer"), overlay=$("#cart-overlay"), checkout=$("#checkout-modal");
  const supabaseReady=!!(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase);
  const db=supabaseReady?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;

  function normalizeProduct(p) {
    let prices=p.prices||{};
    if(typeof prices==="string"){try{prices=JSON.parse(prices)}catch(_){prices={}}}
    return {...p,prices:{Small:Number(prices.Small??prices.small??0),Medium:Number(prices.Medium??prices.medium??0),Large:Number(prices.Large??prices.large??0)},is_active:p.is_active!==false};
  }
  async function loadProducts() {
    if(db) {
      const {data,error}=await db.from("products").select("*").eq("is_active",true).order("created_at",{ascending:true});
      if(!error && Array.isArray(data) && data.length) products=data.map(normalizeProduct);
      else if(!error && Array.isArray(data) && !data.length) products=[];
      else console.warn("Could not load live products; using built-in catalogue.",error);
    }
    renderCategoryFilters();
    renderProducts();
    renderCart();
  }
  function renderCategoryFilters() {
    const categories=[...new Set(products.map(p=>p.category).filter(Boolean))];
    $("#category-filters").innerHTML=[`<button class="filter active" data-category="All">All bouquets</button>`,...categories.map(c=>`<button class="filter" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`)].join("");
  }
  function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  function renderProducts(category="All") {
    const list=products.filter(p=>category==="All"||p.category===category);
    $("#product-count").textContent=`${list.length} designs`;
    grid.innerHTML=list.length?list.map(p=>`<article class="product-card">
      <div class="product-image"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">${p.tag?`<span class="product-tag">${escapeHtml(p.tag)}</span>`:""}
      <div class="product-add"><select class="size-select" aria-label="Choose size for ${escapeHtml(p.name)}" data-size-select="${escapeHtml(p.id)}">
      ${["Small","Medium","Large"].map(s=>`<option value="${s}" ${s==="Medium"?"selected":""}>${s} · ${money(p.prices[s])}</option>`).join("")}</select><button class="quick-add" data-add="${escapeHtml(p.id)}" aria-label="Add ${escapeHtml(p.name)} to bag">+</button></div></div>
      <div class="product-info"><div><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||"")}</p></div></div></article>`).join(""):`<div class="empty-products">New bouquets are coming soon. Please check back again. ✿</div>`;
  }
  function saveCart(){localStorage.setItem("semjo-cart",JSON.stringify(cart));renderCart()}
  function addProduct(id,size="Medium"){
    const p=products.find(x=>x.id===id);if(!p)return;
    const existing=cart.find(x=>x.id===id&&x.size===size);
    if(existing)existing.qty++;else cart.push({id:p.id,size,qty:1});
    saveCart();openCart();
  }
  function cartRows(){return cart.map(item=>{const p=products.find(x=>x.id===item.id);return p?{...item,product:p,price:Number(p.prices[item.size]||0)}:null}).filter(Boolean)}
  function renderCart(){
    const rows=cartRows(),count=rows.reduce((a,x)=>a+x.qty,0),total=rows.reduce((a,x)=>a+x.price*x.qty,0);
    $("#cart-count").textContent=count;$("#cart-subtotal").textContent=money(total);
    $("#cart-items").innerHTML=rows.length?rows.map(x=>`<div class="cart-line"><img src="${escapeHtml(x.product.image)}" alt=""><div><h4>${escapeHtml(x.product.name)}</h4><p>${x.size} · ${money(x.price)}</p><div class="qty-controls"><button data-qty="${escapeHtml(x.id)}|${x.size}|-1">−</button><span>${x.qty}</span><button data-qty="${escapeHtml(x.id)}|${x.size}|1">+</button></div></div><span class="cart-line-price">${money(x.price*x.qty)}</span></div>`).join(""):`<div class="empty-cart">Your bag is waiting for a little bloom. ✿</div>`;
    $("#checkout-button").disabled=!rows.length;$("#checkout-button").style.opacity=rows.length?1:.45;
  }
  function openCart(){cartDrawer.classList.add("open");overlay.classList.add("show");cartDrawer.setAttribute("aria-hidden","false")}
  function closeCart(){cartDrawer.classList.remove("open");overlay.classList.remove("show");cartDrawer.setAttribute("aria-hidden","true")}
  function openCheckout(){if(!cartRows().length)return;closeCart();checkout.classList.add("show");$("#checkout-content").classList.remove("hidden");$("#order-success").classList.add("hidden");renderReview()}
  function renderReview(){const rows=cartRows(),total=rows.reduce((a,x)=>a+x.price*x.qty,0);$("#checkout-review").innerHTML=`<strong>Order summary</strong><br>${rows.map(x=>`${escapeHtml(x.product.name)} (${x.size}) × ${x.qty} — ${money(x.price*x.qty)}`).join("<br>")}<hr style="border:0;border-top:1px solid #ded4c7"><strong>Total: ${money(total)}</strong>`}
  function minDate(){const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
  $("#deliveryDate")?.setAttribute("min",minDate());
  document.addEventListener("click",e=>{
    const add=e.target.closest("[data-add]");if(add){const sel=document.querySelector(`[data-size-select="${CSS.escape(add.dataset.add)}"]`);addProduct(add.dataset.add,sel?sel.value:"Medium")}
    const qty=e.target.closest("[data-qty]");if(qty){const [id,size,delta]=qty.dataset.qty.split("|");const item=cart.find(x=>x.id===id&&x.size===size);if(item){item.qty+=Number(delta);if(item.qty<=0)cart=cart.filter(x=>x!==item);saveCart()}}
  });
  $("#category-filters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;document.querySelectorAll("#category-filters .filter").forEach(x=>x.classList.toggle("active",x===b));renderProducts(b.dataset.category)});
  $("#open-cart").onclick=openCart;$("#close-cart").onclick=closeCart;overlay.onclick=closeCart;
  $("#checkout-button").onclick=openCheckout;$("#close-checkout").onclick=()=>checkout.classList.remove("show");
  $("#finish-order").onclick=()=>{checkout.classList.remove("show");cart=[];saveCart();window.scrollTo({top:0,behavior:"smooth"})};
  $("#fulfilment").addEventListener("change",e=>{const delivery=e.target.value==="Delivery";$("#address-field").classList.toggle("hidden",!delivery);$("#address-field").querySelector("textarea").required=delivery});
  $("#checkout-form").elements.orderFor.addEventListener("change",e=>{$("#recipient-fields").classList.toggle("hidden",e.target.value!=="Someone else");$("#recipient-fields").querySelector('[name="recipientName"]').required=e.target.value==="Someone else"});
  $("#checkout-form").elements.deliveryDate.min=minDate();
  $("#footer-contact").href=cfg.whatsappNumber?`https://wa.me/${cfg.whatsappNumber}`:"#shop";
  $("#year").textContent=new Date().getFullYear();
  $("#checkout-form").addEventListener("submit",async e=>{
    e.preventDefault();const form=e.currentTarget,fd=new FormData(form),data=Object.fromEntries(fd.entries());
    const rows=cartRows();if(!rows.length)return;
    const items=rows.map(x=>({product_id:x.id,product_name:x.product.name,size:x.size,quantity:x.qty,unit_price:x.price,line_total:x.price*x.qty}));
    const total=rows.reduce((a,x)=>a+x.price*x.qty,0);
    const order={customer_name:data.customerName,email:data.email,phone:data.phone,order_for:data.orderFor,recipient_name:data.recipientName||null,recipient_phone:data.recipientPhone||null,requested_date:data.deliveryDate,fulfilment_method:data.fulfilment,delivery_address:data.fulfilment==="Delivery"?data.address:null,greeting_card_message:data.cardMessage||null,notes:data.notes||null,items,total_amount:total,currency:cfg.currency||"RM",status:"pending"};
    const btn=$("#place-order"),err=$("#form-error");btn.disabled=true;btn.textContent="Submitting...";err.textContent="";
    try{
      let reference="SJ"+Date.now().toString().slice(-8);
      if(db){const {error}=await db.from("orders").insert({...order,order_number:reference});if(error)throw error}
      else{const local=JSON.parse(localStorage.getItem("semjo-orders")||"[]");local.push({...order,order_number:reference,created_at:new Date().toISOString()});localStorage.setItem("semjo-orders",JSON.stringify(local))}
      $("#order-reference").textContent=reference;$("#checkout-content").classList.add("hidden");$("#order-success").classList.remove("hidden");
      if(cfg.whatsappNumber){const msg=`Hello Semjo19_florist! I submitted order ${reference}. Name: ${order.customer_name}. Total: ${money(total)}. Please help confirm my order.`;window.open(`https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(msg)}`,"_blank","noopener")}
    }catch(error){console.error(error);err.textContent="Sorry, your order could not be submitted. Please check your connection and try again."}
    finally{btn.disabled=false;btn.innerHTML='Place order <span>↗</span>'}
  });
  loadProducts();
})();