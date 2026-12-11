// A touch can reveal an overlay on pointer-up before the browser delivers its
// compatibility click. That click may be retargeted to a newly inserted action.
// A real tap on an existing action must have begun inside that same control;
// native keyboard/assistive activation remains direct and requires no pointer.
export function allowAssociatedControlActivation({detail=1,pointerType='',firesTouchEvents=false,modality='none'}={},control,origin){
 if(detail===0)return true;
 if(pointerType!=='touch'&&pointerType!=='pen'&&!firesTouchEvents&&modality!=='touch')return true;
 return !!origin&&!!control?.contains(origin);
}
