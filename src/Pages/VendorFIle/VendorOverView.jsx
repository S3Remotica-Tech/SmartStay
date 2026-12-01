/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, useRef } from "react";
import { Add, Flash, Call, Location, Warning2, AddCircle } from "iconsax-react";
import { useDispatch, useSelector } from "react-redux";
import { PiDotsThreeOutlineVerticalFill } from "react-icons/pi";
import VendorExpenseHistory from "./VendorExpenseHistory";
import VendorComments from "./VendorComments";
import VendorPaymentHistory from "./VendorPaymentHistory";
import VendorDetailsOverview from "./VendorDetailsOverview";
import { useHasPermission } from "../../Utils/Permission";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";

function VendorOverView({
  show,
  onClose,
  handleShowSettlement,
  selectedVendorId,
  trigger,
}) {
  const state = useSelector((state) => state);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // const location = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedMonth, setSelectedMonth] = useState("");

  const VendorOverView = state.ComplianceList?.vendorOverview;

  const { canWriteModule: canWriteVendor } = useHasPermission("Vendor");

  const { canWriteModule: canWriteExpense } = useHasPermission("Expense");

  const handleShow = () => {
    navigate(`/add-expense/${state.login.selectedHostel_Id}`, {
      state: {
        isVendorOverViewWay: true,
        selectedVendorId: selectedVendorId,
      },
    });
  };
  const handleSelected = (selectedPeriod) => {
    setSelectedMonth(selectedPeriod?.type);
  };



  const previousVendorRequestRef = useRef(null);

  useEffect(() => {
    if (!selectedVendorId) return;
    const payload = {
      vendorId: selectedVendorId,
      period: selectedMonth,
    };
    const requestKey = JSON.stringify(payload);
    if (previousVendorRequestRef.current === requestKey) return;
    previousVendorRequestRef.current = requestKey;
    dispatch({
      type: "PARTICULAR_VENDOR_OVERVIEW_SAGA",
      payload,
    });
  }, [selectedVendorId, selectedMonth]);


  const previousVendorSettleRequestRef = useRef(null);

  useEffect(() => {
    if (!state.login?.selectedHostel_Id && !selectedVendorId) return;

    const payload = {
      hostelId: state.login?.selectedHostel_Id,
      vendorId: Number(selectedVendorId),
    };

    const requestKey = JSON.stringify({
      ...payload,
      trigger,
    });

    if (previousVendorSettleRequestRef.current === requestKey) return;

    previousVendorSettleRequestRef.current = requestKey;

    dispatch({
      type: "VENDOR_SETTLE_INITIALIZE_SAGA",
      payload,
    });
  }, [state.login?.selectedHostel_Id, selectedVendorId, trigger, dispatch]);

  useEffect(() => {
    if (trigger) {
      setActiveTab("expenses");
    } else {
      setActiveTab("overview");
    }
  }, [trigger]);

  useEffect(() => {
    if (
      state.ExpenseList.StatusCodeForAddExpenseSuccess === 201 ||
      state.ExpenseList.StatusCodeForUpdateExpenseSuccess === 200
    ) {
      setTimeout(() => {
        dispatch({ type: "CLEAR_ADD_EXPENSE_SATUS_CODE" });
        dispatch({ type: "REMOVE_UPDATE_EXPENSE_REDUCER" });
      }, 2000);
    }
  }, [
    state.ExpenseList.StatusCodeForAddExpenseSuccess,
    state.ExpenseList.StatusCodeForUpdateExpenseSuccess,
  ]);

  return (
    <div className="font-gilroy">
      <div
        className={`fixed  inset-0 bg-black/40 z-40 transition-opacity duration-300 ${show ? "opacity-100 visible" : "opacity-0 invisible"
          }`}
      // onClick={onClose}
      />

      <div className="fixed top-2 right-2 bottom-2 w-full max-w-[1000px] bg-white z-50 rounded-md flex flex-col">
        <div className="px-6 py-1">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mt-2">
                <h2 className="text-[24px] font-semibold text-[#222] capitalize">
                  {VendorOverView?.businessName || "-"}
                </h2>

                <span className="px-2 py-1 rounded text-[10px] bg-[#E8F0FF] text-[#338BFF] font-medium">
                  {VendorOverView?.vendorCode}
                </span>

                <span className="px-2 py-1 rounded text-[10px] bg-[#038C3D] text-[#FFFFFF] font-medium">
                  Active
                </span>
              </div>

              <div className="flex items-center gap-6 mt-3 text-[13px]">
                <span className="flex items-center gap-1 text-[#4B4B4B]">
                  <Flash size="16" />{" "}
                  {VendorOverView?.vendorCategoryName || "-"}
                </span>
                <span className="flex items-center gap-1 text-[#222222]">
                  <Call size="16" /> {VendorOverView?.businessMobileCode}{" "}
                  {VendorOverView?.mobile}
                </span>
                <span className="flex items-center gap-1 text-[#222222]">
                  <Location size="16" />{" "}
                  {[
                    VendorOverView?.houseNo,
                    VendorOverView?.landMark,
                    VendorOverView?.city,
                    VendorOverView?.state,
                    VendorOverView?.pinCode,
                  ]
                    .filter(Boolean)
                    .join(", ") || "-"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <PiDotsThreeOutlineVerticalFill
                size={18}
                className="cursor-pointer"
              />

              <button data-testid="vendor-over-view-close-btn"
                onClick={onClose}
                className="h-8 w-8 rounded bg-[#FFF3F3] flex items-center justify-center"
              >
                <Add
                  size="24"
                  color="#FF0000"
                  className="cursor-pointer rotate-45"
                />{" "}
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-2">
          <div className="grid grid-cols-2 gap-4 ">
            <div className="bg-[#F9F9F9] border border-[#F9F9F9] rounded-xl p-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-[12px] text-[#888] mb-1">Total Expenses</p>
                  <p className="mt-1 font-semibold mb-1">
                    ₹ {VendorOverView?.summary?.totalExpense || "0.00"}
                  </p>
                </div>

                <div>
                  <p className="text-[12px] text-[#888] mb-1 ">Total Paid</p>
                  <p className="mt-1 font-semibold mb-1">
                    {" "}
                    ₹ {VendorOverView?.summary?.totalPaid || "0.00"}
                  </p>
                </div>

                <div>
                  <p className="text-[12px] text-[#888] mb-1">Outstanding</p>
                  <p className="mt-1 font-semibold text-[#F97316] mb-1">
                    ₹ {VendorOverView?.summary?.outstanding || "0.00"}
                  </p>
                </div>
              </div>

              <p className="mt-2 text-[12px] text-[#1E45E1] mb-1 flex gap-1 items-center">
                <Warning2 size="12" /> Based upon current month
              </p>
            </div>

            <div className="flex justify-end gap-10 items-center">
              <div>
                <p className="text-[12px] text-[#888]">Credit limit</p>

                <p className="font-semibold mt-1">
                  {" "}
                  ₹{VendorOverView?.creditLimit || "0.00"}
                </p>
              </div>

              <div>
                <p className="text-[12px] text-[#888]">Due date</p>

                <p className="font-semibold mt-1">
                  {VendorOverView?.allowCredit
                    ? `${VendorOverView?.creditPeriod} Days`
                    : "-"}
                </p>
              </div>
            </div>
          </div>
          <div className=" mt-4">
            <div className="flex items-center justify-between border-b    ">
              <div className="flex gap-8 ">
                <button data-testid="vendor-over-view-overview-btn"
                  onClick={() => setActiveTab("overview")}
                  className={`pb-3  ${activeTab === "overview"
                    ? "border-b-2 border-[#1E45E1] text-[#222] font-semibold"
                    : "text-[#666]  font-medium"
                    }`}
                >
                  Overview
                </button>
                <button data-testid="vendor-over-view-payments-made-btn"
                  onClick={() => setActiveTab("payments")}
                  className={`pb-3  ${activeTab === "payments"
                    ? "border-b-2 border-[#1E45E1] text-[#222] font-semibold"
                    : "text-[#666] font-medium"
                    }`}
                >
                  Payments Made
                </button>

                <button data-testid="vendor-over-view-expenses-btn"
                  onClick={() => setActiveTab("expenses")}
                  className={`pb-3  ${activeTab === "expenses"
                    ? "border-b-2 border-[#1E45E1] text-[#222] font-semibold"
                    : "text-[#666]  font-medium"
                    }`}
                >
                  Expenses
                </button>

                <button data-testid="vendor-over-view-comments-btn"
                  onClick={() => setActiveTab("comments")}
                  className={`pb-3  ${activeTab === "comments"
                    ? "border-b-2 border-[#1E45E1] text-[#222] font-semibold"
                    : "text-[#666]  font-medium"
                    }`}
                >
                  Comments
                </button>
              </div>

              {activeTab === "payments" && (
                <button data-testid="vendor-over-view-settle-payment-btn"
                  disabled={
                    VendorOverView?.summary?.outstanding <= 0 || !canWriteVendor
                  }
                  onClick={() => handleShowSettlement(true)}
                  className={`px-4 py-2 rounded-lg text-sm ${VendorOverView?.summary?.outstanding <= 0 || !canWriteVendor
                    ? "bg-gray-400 cursor-not-allowed text-white"
                    : "bg-[#1E45E1] text-white hover:bg-[#1838b8]"
                    }`}
                >
                  + Settle Payment
                </button>
              )}

              {activeTab === "expenses" && (
                <button data-testid="vendor-over-view-add-expense-btn"
                  disabled={!canWriteExpense}
                  // disabled
                  onClick={handleShow}
                  className="bg-[#1E45E1] text-white  px-4 py-2 rounded-lg text-sm flex items-center gap-1 disabled:bg-gray-100 disabled:text-gray-500
                        disabled:cursor-not-allowed "
                >
                  <AddCircle size="14" /> Add Expense
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto rounded-md">
          {activeTab === "overview" && (
            <VendorDetailsOverview handleSelected={handleSelected} />
          )}

          {activeTab === "payments" && (
            <VendorPaymentHistory selectedVendorId={selectedVendorId} />
          )}

          {activeTab === "expenses" && (
            <VendorExpenseHistory selectedVendorId={selectedVendorId} />
          )}

          {activeTab === "comments" && (
            <VendorComments selectedVendorId={selectedVendorId} />
          )}
        </div>
      </div>
    </div>
  );
}
VendorOverView.propTypes = {
  show: PropTypes.bool,
  onClose: PropTypes.func,
  handleShowSettlement: PropTypes.func,
  selectedVendorId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  trigger: PropTypes.any,
};

export default VendorOverView;
