import React from "react";
import { DsCard } from "../../../../DesignSystem";
import Skeleton from "../../../../Utils/Skeleton";

/** Loading skeleton for a flat named list (search bar + four rows). */
function LoadingRows() {
  return (
    <DsCard className="flex flex-col p-0" aria-busy="true">
      <div className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px]">
        <Skeleton className="h-[36px] w-[280px]" />
      </div>
      {[0, 1, 2, 3].map((key) => (
        <div
          key={key}
          className="flex items-center gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[14px] last:border-b-0"
        >
          <Skeleton className="size-[36px]" />
          <Skeleton className="h-[16px] w-[200px]" />
        </div>
      ))}
    </DsCard>
  );
}

export default LoadingRows;
