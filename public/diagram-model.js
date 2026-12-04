// All three scenarios use the same architecture-map renderer and interactions.
(function (root) {
  function card(name, id, file, start, end, tone, color, icon, focus) {
    return {name:name, id:id, file:file, line:focus || start,
      path:file + ' L' + start + (end !== start ? '–' + end : ''),
      tone:tone, color:color, icon:icon};
  }
  function stage(id, title, cards) { return {id:id, title:title, cards:cards}; }
  function model(task, edited) {
    if (task === 'c3') {
      var shift = edited ? 2 : 0;
      return {
        title:'HELLO PLAYGROUND ARCHITECTURE AND REVIEW EVIDENCE',
        stages:[
          stage('01','HTTP entry',[
            card('Server',7,'app.py',30+shift,32+shift,'server','#b49aff','⚙',30+shift),
            card('Router',4,'app.py',11+shift,15+shift,'router','#f0cd65','◉',13+shift)]),
          stage('02','Hello route',[card('Greeting',3,'app.py',6,7+shift,'function','#80e1a2','◇',7+shift)]),
          stage('03','Guide route',[
            card('Guide loader',5,'app.py',17+shift,19+shift,'function','#ed9ed0','◇',18+shift),
            card('Guide page',2,'guide.html',5,8,'page','#8ec8ff','■',6)]),
          stage('04','HTTP output',[card('Response',6,'app.py',24+shift,27+shift,'page','#ffc274','■',25+shift)])
        ],
        edges:[
          {f:7,t:4,label:'dispatches request',color:'#b49aff',route:'across'},
          {f:4,t:3,label:'passes name',color:'#edce65'},
          {f:3,t:6,label:'returns greeting',color:'#80e1a2',route:'left'},
          {f:4,t:5,label:'selects guide',color:'#ed9ed0',route:'right'},
          {f:5,t:2,label:'reads page',color:'#ed9ed0',route:'across'},
          {f:2,t:6,label:'returns HTML',color:'#8ec8ff'}
        ]
      };
    }
    if (task === 'c2') return {
      title:'CHECKOUT TRACE ARCHITECTURE AND REVIEW EVIDENCE',
      note:'The discounted $45 is computed, but the fee uses the original $55. Expected shipping: $5; actual shipping: $0.',
      stages:[
        stage('01','Policy & entry',[
          card('Shipping policy',4,'README.md',3,5,'page','#f0cd65','■',3),
          card('quote_shipping',1,'checkout.py',14,17,'router','#b49aff','◉',17)]),
        stage('02','Discount',[card('discounted_subtotal',2,'checkout.py',4,6,'function','#8ec8ff','◇',4)]),
        stage('03','Shipping fee',[card('shipping_fee',3,'checkout.py',9,11,'function','#ff8b83','◇',9)])
      ],
      edges:[
        {f:4,t:3,label:'requires discounted',color:'#f0cd65',route:'left'},
        {f:1,t:2,label:'computes discount',color:'#8ec8ff'},
        {f:1,t:3,label:'BUG: passes raw subtotal',color:'#ff8b83',route:'right'}
      ]
    };
    if (task === 'c1') return {
      title:'SHIRT CHECKOUT ARCHITECTURE AND REVIEW EVIDENCE',
      note:'Both return paths return the same total. Lines 13–14 can be removed, keeping the final return on line 15. The code is unchanged.',
      stages:[
        stage('01','Entry',[card('order_total',1,'order.py',9,15,'router','#b49aff','◉',9)]),
        stage('02','Compute',[
          card('subtotal',2,'order.py',1,2,'function','#8ec8ff','◇',1),
          card('shipping_fee',3,'order.py',5,6,'function','#f0cd65','◇',5)]),
        stage('03','Return paths',[
          card('Return for qty = 1',4,'order.py',13,14,'server','#80e1a2','↩',13),
          card('Return otherwise',5,'order.py',15,15,'server','#80e1a2','↩',15)])
      ],
      edges:[
        {f:1,t:2,label:'calls subtotal',color:'#8ec8ff',port:-12,lane:-8},
        {f:1,t:3,label:'calls shipping_fee',color:'#f0cd65',port:12,lane:8},
        {f:1,t:4,label:'quantity == 1',color:'#80e1a2',route:'left'},
        {f:1,t:5,label:'otherwise',color:'#80e1a2',route:'right'}
      ]
    };
    throw new Error('Unknown diagram scenario: ' + task);
  }
  root.PageGuideDiagrams = {model:model};
})(globalThis);
