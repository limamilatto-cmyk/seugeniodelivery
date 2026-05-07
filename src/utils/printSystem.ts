 import { ReceiptOrder } from "./escpos";
 
 export function printReceiptHTML(order: ReceiptOrder) {
   const now = new Date().toLocaleString("pt-BR");
    
    // If in Electron, use the silent print API
    if ((window as any).electronAPI?.printHTML) {
      // We'll pass the HTML to a hidden window in Electron
      (window as any).electronAPI.printHTML({ 
        html: `
          <style>
            @page { margin: 0; size: 58mm auto; }
            body { 
              font-family: 'Courier New', Courier, monospace; 
              width: 58mm; 
              margin: 0; 
              padding: 2mm;
              font-size: 11px;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .large { font-size: 14px; }
            .dashed { border-top: 1px dashed black; margin: 5px 0; }
            .flex { display: flex; justify-content: space-between; }
          </style>
          <div class="center bold large">${order.storeName || "PEDIDO"}</div>
          <div class="dashed"></div>
          <div class="center bold">PEDIDO #${order.orderNumber}</div>
          <div class="center">${now}</div>
          <div class="dashed"></div>
          <div class="bold">Cliente: ${order.customerName}</div>
          ${order.customerPhone ? `<div>Tel: ${order.customerPhone}</div>` : ''}
          <div class="dashed"></div>
          <div class="bold">ITENS:</div>
          ${order.items.map(item => `
            <div class="flex">
              <span>${item.qty}x ${item.name.split('\n')[0]}</span>
              <span>R$ ${(item.price * item.qty).toFixed(2)}</span>
            </div>
          `).join('')}
          <div class="dashed"></div>
          <div class="flex bold">
            <span>TOTAL:</span>
            <span>R$ ${order.total.toFixed(2)}</span>
          </div>
          <div class="dashed"></div>
          <div class="center">Obrigado!</div>
        `
      });
      return;
    }

   const html = `
     <html>
       <head>
         <style>
           @page { margin: 0; size: 58mm auto; }
           body { 
             font-family: 'Courier New', Courier, monospace; 
             width: 58mm; 
             margin: 0; 
             padding: 5mm;
             font-size: 12px;
             line-height: 1.2;
           }
           .center { text-align: center; }
           .bold { font-weight: bold; }
           .large { font-size: 16px; }
           .dashed { border-top: 1px dashed black; margin: 5px 0; }
           .flex { display: flex; justify-content: space-between; }
           .items { margin: 10px 0; }
         </style>
       </head>
       <body>
         <div class="center bold large">${order.storeName || "PEDIDO"}</div>
         <div class="dashed"></div>
         <div class="center bold">PEDIDO #${order.orderNumber}</div>
         <div class="center">${now}</div>
         <div class="dashed"></div>
         <div class="bold">Cliente: ${order.customerName}</div>
         ${order.customerPhone ? `<div>Tel: ${order.customerPhone}</div>` : ''}
         ${order.origin ? `<div>Origem: ${order.origin}</div>` : ''}
         ${order.paymentMethod ? `<div>Pagamento: ${order.paymentMethod}</div>` : ''}
         <div class="dashed"></div>
         <div class="bold">ITENS:</div>
         <div class="items">
           ${order.items.map(item => `
             <div class="flex">
               <span>${item.qty}x ${item.name.split('\n')[0]}</span>
               <span>R$ ${(item.price * item.qty).toFixed(2)}</span>
             </div>
             ${item.name.split('\n').slice(1).map(line => line.trim() ? `<div style="padding-left: 15px; font-size: 10px;">${line}</div>` : '').join('')}
           `).join('')}
         </div>
         <div class="dashed"></div>
         <div class="flex">
           <span>Subtotal:</span>
           <span>R$ ${order.subtotal.toFixed(2)}</span>
         </div>
         ${order.deliveryFee > 0 ? `
           <div class="flex">
             <span>Entrega:</span>
             <span>R$ ${order.deliveryFee.toFixed(2)}</span>
           </div>
         ` : ''}
         ${order.discount > 0 ? `
           <div class="flex">
             <span>Desconto:</span>
             <span>-R$ ${order.discount.toFixed(2)}</span>
           </div>
         ` : ''}
         <div class="flex bold large">
           <span>TOTAL:</span>
           <span>R$ ${order.total.toFixed(2)}</span>
         </div>
         ${order.notes ? `
           <div class="dashed"></div>
           <div class="bold">OBS:</div>
           <div>${order.notes}</div>
         ` : ''}
         <div class="dashed"></div>
         <div class="center">Obrigado pela preferência!</div>
       </body>
       <script>
         window.onload = () => {
           window.print();
           setTimeout(() => {
             window.close();
           }, 500);
         };
       </script>
     </html>
   `;
 
   const win = window.open('', '_blank', 'width=400,height=600');
   if (win) {
     win.document.write(html);
     win.document.close();
   } else {
     alert("Por favor, habilite popups para imprimir.");
   }
 }