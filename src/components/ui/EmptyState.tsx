interface EmptyStateProps{
title:string;
description:string;
}

export default function EmptyState({
title,
description
}:EmptyStateProps){

return (
<div className="
rounded-3xl
border
bg-white
p-10
text-center
">

<h3 className="font-semibold">
{title}
</h3>

<p className="text-gray-500 mt-2">
{description}
</p>

</div>
)

}