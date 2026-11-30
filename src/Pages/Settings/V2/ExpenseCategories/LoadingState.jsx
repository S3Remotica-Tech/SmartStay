import React from "react";
import { DsCard } from "../../../../DesignSystem";
import Skeleton from "../../../../Utils/Skeleton";

/** Loading skeleton for Expense categories: category rows with sub-category chips. */
function LoadingState() {
  return (
    <DsCard className="flex flex-col p-0" aria-busy="true">
      <div className="flex items-center gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px]">
        <Skeleton className="h-[36px] w-[280px]" />
      </div>
      {[0, 1, 2].map((key) => (
        <div
          key={key}
          className="flex flex-col gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[16px] last:border-b-0"
        >
          <div className="flex items-center gap-[12px]">
            <Skeleton className="size-[36px]" />
            <Skeleton className="h-[16px] w-[180px]" />
          </div>
          <div className="flex gap-[8px] sm:pl-[48px]">
            <Skeleton className="h-[32px] w-[96px]" rounded="rounded-full" />
            <Skeleton className="h-[32px] w-[120px]" rounded="rounded-full" />
            <Skeleton className="h-[32px] w-[80px]" rounded="rounded-full" />
          </div>
        </div>
      ))}
    </DsCard>
  );
}

export default LoadingState;
