interface ModalProps{
open:boolean;
title:string;
children:React.ReactNode;
onClose:()=>void;
}

export default function Modal({
open,
title,
children,
onClose
}:ModalProps){

if(!open) return null;

return (
<div className="
fixed
inset-0
bg-black/20
flex
items-center
justify-center
p-5
">

<div className="
bg-white
rounded-3xl
p-6
w-full
max-w-lg
animate-in
">

<div className="
flex
justify-between
mb-5
">

<h3 className="font-semibold text-lg">
{title}
</h3>

<button onClick={onClose}>
✕
</button>

</div>

{children}

</div>

</div>
)

}