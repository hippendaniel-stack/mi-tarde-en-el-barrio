'use strict';
// Una pantalla por pareja. Las respuestas se comprueban en el navegador.
const classroomIds=['lugares','compras'];
const inClass=id=>classroomIds.includes(id);
const classroom={
  lugares:{
    title:'¿Dónde estoy?',pic:0,count:6,
    subtitle:'Da dos pistas. Tu pareja busca el lugar en el mapa.',
    first:'Describe el lugar con dos pistas. No digas el nombre.',
    second:'Haz una pregunta y toca el lugar en el mapa.',
    solo:'Lee las pistas y toca el lugar en el mapa.',
    help:'Di qué hay en el lugar y qué haces allí. Tu pareja puede hacer preguntas. Después, toca el nombre del lugar en el mapa.'
  },
  compras:{
    title:'¿Me alcanza?',pic:1,count:4,
    subtitle:'Busca una tienda en el mapa y compra sin gastar de más.',
    first:'Busca la tienda en el mapa. Pregunta los precios y haz tu pedido.',
    second:'Vende los productos y escribe el total en palabras.',
    solo:'Busca la tienda, elige dos productos y escribe el total en palabras.',
    help:'Toca la tienda en el mapa. Quien compra sabe cuánto dinero tiene. Quien vende tiene la lista de precios. Busquen una compra posible. Para el total, escribe un número en letras, por ejemplo, ocho.'
  }
};
const riddles=[
  [0,'la ferretería','un martillo','comprar herramientas','Hay martillos y clavos.','Aquí compro herramientas.'],
  [1,'Tamales Lupita','maíz','comer un tamal','Tengo hambre.','Aquí pido un tamal de pollo.'],
  [2,'el salón de belleza','un espejo','cortarme el pelo','Hay espejos y sillas.','Aquí me corto el pelo.'],
  [3,'la pescadería','hielo','comprar comida del mar','Hay hielo en el mostrador.','Aquí compro pescado fresco.'],
  [4,'la iglesia','una cruz','ver una puerta roja','Hay una cruz en la pared.','La puerta es roja.'],
  [5,'la bodega','pan y leche','comprar agua','Venden pan y leche.','Es una tienda pequeña en la avenida Lexington.'],
  [6,'la floristería','rosas','comprar un ramo','Aquí hay rosas y otras plantas.','Compro un ramo para Ana.'],
  [7,'Santa Cecilia','una iglesia de ladrillo','ver dos puertas rojas','Veo una iglesia de ladrillo.','Hay dos puertas rojas.'],
  [8,'el mural','una bicicleta','ver arte en la calle','Hay una mujer pintada en la pared.','Veo una bicicleta en la calle 111.']
];
const pricesInWords=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince'];
// Cada encargo tiene más de una solución. Los precios son ficticios.
const shopRounds=[
  {pic:1,budget:7,want:'Quieres un tamal de pollo y una bebida.',must:[0,0],
   groups:[['Un tamal',['de pollo',4],['de queso',3],['de frijoles',3]],['Una bebida',['agua',1],['jugo',3],['chocolate caliente',4]]]},
  {pic:6,budget:10,want:'Quieres flores y una tarjeta roja para Ana.',must:[1,1],
   groups:[['Flores',['dos rosas',5],['tres girasoles',7],['un ramo grande',10]],['Una tarjeta',['blanca',2],['roja',3],['verde',1]]]},
  {pic:5,budget:8,want:'Quieres un sándwich y una botella de agua.',must:[1,0],
   groups:[['Un sándwich',['de queso',4],['de jamón',6],['de pollo',7]],['Una bebida',['agua',2],['jugo',3],['leche',2]]]},
  {pic:1,budget:9,want:'Quieres dos tamales de queso y algo para beber.',must:[0,1],
   groups:[['Dos tamales',['de pollo',7],['de queso',6],['de frijoles',5]],['Una bebida',['café',2],['jugo',3],['chocolate caliente',4]]]},
  {pic:5,budget:6,want:'Quieres dos manzanas y algo de pan.',must:[0,2],
   groups:[['Fruta',['tres naranjas',4],['dos plátanos',2],['dos manzanas',3]],['Pan',['un pan pequeño',1],['dos panes',3],['un pan grande',4]]]},
  {pic:3,budget:12,want:'Quieres pescado y dos limones.',must:[1,0],
   groups:[['Pescado',['una trucha',6],['un salmón',10],['un atún',11]],['Limones',['dos limones',2],['tres limones',3],['cuatro limones',4]]]},
  {pic:0,budget:12,want:'Quieres un martillo y una caja de clavos pequeños.',must:[1,0],
   groups:[['Un martillo',['pequeño',6],['mediano',9],['grande',11]],['Una caja de clavos',['pequeños',3],['grandes',4],['medianos',3]]]}
];
const decks={lugares:riddles,compras:shopRounds};
const firstRole=()=>state.index%2?'B':'A';
const secondRole=()=>state.index%2?'A':'B';
const currentCard=()=>decks[active][state.deck[state.index]];
const clean=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,!¡¿?]/g,'').replace(/\s+/g,' ').trim();
function stageClass(step){
  state.phase=step;save();renderGame();
}
function classroomIntro(g){
  mapChoice(w=>openTour(w));
  promptFor('En clase · '+g.count+' rondas',g.title,'En parejas, con una sola pantalla.');
  const turns=el('div','turns');
  for(const [role,line] of [['A',g.first],['B',g.second]]){
    const row=el('p');row.append(el('strong','',role),el('span','',line));turns.append(row);
  }
  turns.append(el('p','switchNote','Cambien de papel en cada ronda.'));
  $('exercise').append(turns);
  function begin(solo){
    state.solo=solo;state.started=true;state.answers=[];
    state.deck=mix(decks[active].map((_,i)=>i)).slice(0,g.count);

    startClassRound();
  }
  next('Empezar en pareja',()=>begin(false));
  button($('continue'),'Jugar individualmente',()=>begin(true));
}
function startClassRound(){
  state.draft='';state.basket=[-1,-1];state.tries=0;
  state.storeFound=false;regionSouth=false;
  stageClass(state.solo?'answer':'ready');
}
function roundPrompt(title,line,role=''){
  const count=state.deck.length;
  const who=state.solo?'Individual':role?'Turno de '+role:'En pareja';
  promptFor('Ronda '+(state.index+1)+' de '+count+' · '+who,title,line);
}
function classroomGame(){
  const g=classroom[active];
  if(state.done){classSummary(g);return}
  if(!state.deck){classroomIntro(g);return}
  const a=firstRole(),b=secondRole();
  if(state.phase==='ready'){
    roundPrompt('Turno de '+a,b+', mira a otro lado. '+a+', abre tu tarjeta en secreto.');
    next('Ver mi tarjeta',()=>stageClass('secret'));return;
  }
  const card=currentCard();
  if(state.phase==='solved'){
    classPhoto(state.answers[state.index].pic);
    roundPrompt(state.answers[state.index].title,state.answers[state.index].line);
    if(state.answers[state.index].detail)lines($('exercise'),state.answers[state.index].detail);
    const last=state.index+1===state.deck.length;
    next(last?'Ver el resumen':state.solo?'Siguiente ronda':'Cambiar de turno',()=>{
      if(last){finish();return}
      state.index++;startClassRound();
    });
    return;
  }
  const secret=state.phase==='secret';
  if(active==='lugares')playPlace(card,secret,a,b);

  if(active==='compras')playShop(card,secret,a,b);
}
function classPhoto(pic){
  const place=walks.find(w=>w.pic===pic);
  overview(place);sitePhoto(place,place.title);
}
function passScreen(b){
  next('Ocultar y pasar a '+b,()=>stageClass('answer'));
}
function classResult(pic,title,line,detail=''){
  state.answers[state.index]={pic,title,line,detail};
  stageClass('solved');
}
function classError(title,detail){
  state.tries++;recordError(state.index);feedback(title,detail,false);
}
function classSummary(g){
  mapChoice(w=>openTour(w));
  promptFor('Actividad completa',g.title,'Repasa las frases de la clase.');
  const list=el('ol','classSummary');
  for(const {pic,line} of state.answers){
    const item=el('li'),name=walks.find(w=>w.pic===pic).title;
    const text=el('div');
    text.append(el('strong','',name),el('p','',line));
    item.append(photo(pic,''),text);list.append(item);
  }
  $('exercise').append(list);
  const nextId={lugares:'colores',compras:'frases'}[active];
  link($('continue'),games.find(g=>g.id===nextId).title,nextId,'primary');
  button($('continue'),'Otra vez',resetGame);
}
// Una respuesta escrita por turno. Acepta mayúsculas, espacios y teclados sin tildes.
function writeAnswer(label,check){
  const field=el('input','classInput');
  field.type='text';field.value=state.draft||'';field.maxLength=75;
  field.setAttribute('autocomplete','off');field.setAttribute('autocapitalize','none');
  field.spellcheck=false;
  const group=el('label','answerField');group.append(el('span','',label),field);
  $('exercise').append(group);
  const submit=next('Comprobar',()=>{
    if(clean(field.value))check(clean(field.value));
    else field.focus();
  });
  submit.disabled=!clean(field.value);
  field.oninput=()=>{state.draft=field.value;submit.disabled=!clean(field.value);feedback('');save()};
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit.click()}};
  return field;
}
function classNote(text){$('exercise').append(el('p','dialogue',text))}
function playPlace(card,secret,a,b){
  const [pic,place,thing,verb,line1,line2]=card;
  const site=walks.find(w=>w.pic===pic);
  if(secret){
    classPhoto(pic);
    roundPrompt('Da dos pistas.', 'Describe el lugar sin decir su nombre. '+b+' no mira.',a);
    classNote('Aquí hay…');lines($('exercise'),thing);
    classNote('Aquí puedo…');lines($('exercise'),verb);
    lines($('exercise'),'','Estoy en '+streetOf(site)+'.');
    next('Ocultar y pasar a '+b,()=>{regionSouth=false;stageClass('answer')});
    return;
  }
  roundPrompt('¿Dónde estoy?',state.solo?classroom.lugares.solo:'Haz una pregunta y toca el lugar en el mapa.',b);
  classNote(state.solo?line1+' '+line2:'¿Qué hay allí? ¿En qué calle estás?');
  if(state.solo)lines($('exercise'),'Estoy en '+streetOf(site)+'.');
  mapChoice(w=>{
    if(w.pic!==pic){
      classError('Prueba con otro lugar.',state.solo?'Lee las pistas otra vez.':'Pide otra pista.');return;
    }
    classResult(pic,'¡Aquí estoy!','Estás en '+place+'.',w.address+'. '+line1+' '+line2);
  });
}
function streetOf(w){
  return ['la calle 112','la calle 112','la calle 112','la Tercera Avenida','la calle 112','la avenida Lexington','la avenida Lexington','la calle 106','la calle 111'][w.pic];
}
function playShop(card,secret,a,b){
  const {pic,want,budget,groups,must}=card;
  const mission='Tienes '+budget+' dólares. '+want;
  if(!state.storeFound){
    roundPrompt('¿Dónde compras?',mission,state.solo?'':a);
    classNote('Toca la tienda en el mapa.');
    mapChoice(w=>{
      if(w.pic!==pic){
        classError('Aquí no hay todo lo que necesitas.','Busca otra tienda.');return;
      }
      state.storeFound=true;save();renderGame();
    },false);
    return;
  }
  if(secret){
    classPhoto(pic);
    roundPrompt('Tú compras.',mission,a);
    classNote('¿Cuánto cuesta…? ¿Y cuánto cuestan…?');
    lines($('exercise'),'Recuerda el pedido y tu presupuesto. Pasa la pantalla y pregunta los precios.');
    passScreen(b);return;
  }
  const shop=walks.find(w=>w.pic===pic);overview(shop);
  roundPrompt(shop.title,state.solo?mission:'Tú vendes. Di los precios y marca lo que pide tu pareja.',b);
  const menu=el('div','priceList');$('exercise').append(menu);
  groups.forEach(([title,...options],i)=>{
    const group=el('fieldset');group.append(el('legend','',title));menu.append(group);
    options.forEach(([text,price],j)=>{
      const line=el('label'),option=el('input');
      option.type='radio';option.name='product'+i;option.checked=state.basket[i]===j;
      option.onchange=()=>{state.basket[i]=j;state.draft='';field.value='';field.oninput()};
      line.append(option,el('span','',text),el('strong','','$'+price));group.append(line);
    });
  });
  const field=writeAnswer('Total en palabras',raw=>{
    const [i,j]=state.basket;
    if(i<0||j<0){classError('Falta un producto.','Elige uno de cada grupo.');return}
    if(state.basket[must[0]]!==must[1]){
      classError('El pedido es diferente.',state.solo?'Lee el pedido otra vez.':'Pide a tu pareja que repita el pedido.');return;
    }
    const total=groups[0][i+1][1]+groups[1][j+1][1];
    if(total>budget){classError('No alcanza el dinero.','Busca una opción más barata.');return}
    const n=raw.replace(/^son /,'').replace(/ dolares?$/,'');
    if(n!==pricesInWords[total]){
      classError(Number(n)===total?'Escribe el número en letras.':'Revisa el total.', 'Suma los dos precios y escribe el número en español.');return;
    }
    const change=budget-total;
    const nameOf=(group,n)=>{
      const title=group[0].toLowerCase(),opt=group[n+1][0];
      if(title==='una bebida')return {agua:'una botella de agua',jugo:'un jugo',leche:'un vaso de leche',café:'un café','chocolate caliente':'un chocolate caliente'}[opt];
      if(['pan','fruta','flores','pescado','limones'].includes(title))return opt;
      return title+' '+opt;
    };
    const order=nameOf(groups[0],i)+' y '+nameOf(groups[1],j);
    const line=order[0].toUpperCase()+order.slice(1)+'. Son '+pricesInWords[total]+' dólares.';
    classResult(pic,'¡Compra hecha!',line,'Pagas con '+pricesInWords[budget]+' dólares. '+(change===0?'Pagas el precio exacto.':change===1?'Te queda un dólar.':'Te quedan '+pricesInWords[change]+' dólares.'));
  });
}
