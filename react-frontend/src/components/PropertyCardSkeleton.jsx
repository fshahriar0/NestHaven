export default function PropertyCardSkeleton() {
  return (
    <div className="bg-[#1a1a17] overflow-hidden animate-pulse">
      <div className="h-64 bg-[#2a2a26]" />
      <div className="p-5 space-y-3">
        <div className="h-5 w-2/5 bg-[#2a2a26] rounded-sm" />
        <div className="h-4 w-3/4 bg-[#2a2a26] rounded-sm" />
        <div className="h-3 w-1/3 bg-[#2a2a26] rounded-sm" />
        <div className="border-t border-[rgba(201,169,110,0.06)] pt-3 flex gap-4">
          <div className="h-3 w-10 bg-[#2a2a26] rounded-sm" />
          <div className="h-3 w-10 bg-[#2a2a26] rounded-sm" />
          <div className="h-3 w-14 bg-[#2a2a26] rounded-sm" />
        </div>
      </div>
    </div>
  );
}
