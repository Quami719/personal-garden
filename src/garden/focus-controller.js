// One controller, one hold timer and one pointer-exit timer per Garden.
// A short exit grace lets a pointer cross the gap into its associated title.
// Focus never owns geometry,
// weights, image framing, persistence, or composition requests.
export function createGardenFocusController({onChange=()=>{},onOpen=()=>{},now=()=>Date.now(),setTimer=setTimeout,clearTimer=clearTimeout,holdMs=550,moveTolerance=8,pointerExitMs=160}={}){
 let state={pointer:null,keyboard:null,touch:null,menu:null,modality:'none'},gesture=null,hold,exit,contacts=new Set(),lastTouch=-Infinity;
 const publish=patch=>{if(Object.entries(patch).every(([key,value])=>state[key]===value))return;state={...state,...patch};onChange(state);};
 const cancelHold=()=>{if(hold!==undefined)clearTimer(hold);hold=undefined;};
 const cancelExit=()=>{if(exit!==undefined)clearTimer(exit);exit=undefined;};
 const cancelGesture=()=>{cancelHold();if(gesture)gesture.cancelled=true;};
 const open=id=>{cancelHold();cancelExit();publish({touch:null,pointer:null,menu:null});onOpen(id);};
 return {
  state:()=>state,
  active:()=>state.menu||state.touch||state.keyboard||state.pointer,
  hover(id,pointerType){if(pointerType==='mouse'){cancelExit();publish({pointer:id});}},
  leave(id,associatedOwner=null){cancelExit();if(state.pointer===id&&associatedOwner!==id)exit=setTimer(()=>{exit=undefined;if(state.pointer===id)publish({pointer:null});},pointerExitMs);},
  focus(id){if(state.modality==='keyboard'||state.modality==='none')publish({keyboard:id});},
  blur(id,associatedOwner=null){if(state.keyboard===id&&associatedOwner!==id)publish({keyboard:null});},
  pointerDown({id=null,associatedOwner=null,pointerId=1,pointerType='mouse',x=0,y=0,button=0}){
   cancelExit();publish({modality:pointerType==='touch'||pointerType==='pen'?'touch':'mouse'});if(pointerType!=='touch'&&pointerType!=='pen')return;
   contacts.add(pointerId);if(contacts.size>1){cancelGesture();return;}cancelHold();gesture={id,associatedOwner,pointerId,x,y,cancelled:button!==0,long:false};
   if(id)hold=setTimer(()=>{if(!gesture||gesture.cancelled||contacts.size!==1)return;gesture.long=true;publish({menu:id});},holdMs);
  },
  pointerMove({pointerId=1,x=0,y=0}){if(gesture?.pointerId===pointerId&&Math.hypot(x-gesture.x,y-gesture.y)>moveTolerance)cancelGesture();},
  pointerCancel({pointerId=1}={}){contacts.delete(pointerId);lastTouch=now();cancelGesture();if(!contacts.size)gesture=null;},
  pointerUp({id=null,associatedOwner=null,pointerId=1,pointerType='mouse',x=0,y=0}){
   if(pointerType!=='touch'&&pointerType!=='pen')return;contacts.delete(pointerId);lastTouch=now();cancelHold();const current=gesture;
   if(!current||current.pointerId!==pointerId)return;if(contacts.size){current.cancelled=true;return;}gesture=null;
   if(current.cancelled||current.long||Math.hypot(x-current.x,y-current.y)>moveTolerance)return;
   if(id&&id===current.id){if(state.touch===id)open(id);else publish({touch:id,menu:null,pointer:null});}
   else if(!associatedOwner||associatedOwner!==state.touch&&associatedOwner!==state.menu)publish({touch:null,menu:null});
  },
  activate(id,{detail=1,pointerType='',firesTouchEvents=false}={}){
   // Native keyboard and assistive activations open directly. Sighted touch
   // taps were already discriminated on pointer-up; their click is redundant.
   if(detail===0){open(id);return true;}
   if(firesTouchEvents||pointerType==='touch'||pointerType==='pen'||state.modality==='touch'&&now()-lastTouch<1200)return false;
   open(id);return true;
  },
  context(id){cancelGesture();publish({menu:id});},
  key(key,{id=null,shiftKey=false}={}){publish({modality:'keyboard'});if(key==='ContextMenu'||key==='F10'&&shiftKey){if(id)publish({menu:id});return true;}if(key==='Escape'){cancelGesture();cancelExit();publish({menu:null,touch:null,pointer:null,keyboard:null});return true;}return false;},
  scroll(){cancelGesture();publish({touch:null,menu:null});},
  dismiss(){cancelGesture();cancelExit();publish({pointer:null,touch:null,menu:null,keyboard:null});},
  closeMenu(){publish({menu:null});},
  dispose(){cancelHold();cancelExit();contacts.clear();gesture=null;},
 };
}
