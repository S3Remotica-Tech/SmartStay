/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import PropTypes from "prop-types";

function DeleteExpenseSubCategory({ show, handleClose, deleteItem }) {
  const state = useSelector((state) => state);
  const dispatch = useDispatch();
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleDelete = () => {
    if (deleteItem?.subCategoryId && state.login.selectedHostel_Id) {
      setDeleteLoading(true);
      dispatch({
        type: "DELETE_EXPENSE_SUBCATEGORY_SAGA",
        payload: {
          hostelId: state.login.selectedHostel_Id,
          subCategoryId: deleteItem?.subCategoryId,
        },
      });
    }
  };

  useEffect(() => {
    if (
      state.Settings?.deleteExpenseSubCategoryStatusCode === 200 ||
      state.Settings?.deleteExpenseSubCategoryStatusCode === 204
    ) {
      setDeleteLoading(false);
      handleClose();
      dispatch({ type: "REMOVE_DELETE_EXPENSE_SUBCATEGORY_REDUCER" });
    }
  }, [state.Settings?.deleteExpenseSubCategoryStatusCode]);

  useEffect(() => {
    if (state.Settings?.deleteExpenseSubCategoryError) {
      setDeleteLoading(false);
      dispatch({ type: "REMOVE_DELETE_EXPENSE_SUBCATEGORY_ERROR" });
    }
  }, [state.Settings?.deleteExpenseSubCategoryError]);

  if (!show) return null;

  return (
    <div data-testid="setting-expenses-delete-sub-category-modal"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-[16px] font-gilroy"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="setting-expenses-delete-sub-category-modal-title"
        className="flex w-full max-w-[480px] flex-col items-center rounded-[16px] bg-white px-[24px] pb-[24px] pt-[24px] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)]"
      >
        <h2 id="setting-expenses-delete-sub-category-modal-title"
          className="mb-0 text-center font-gilroy text-lg font-semibold text-gray-900"
        >
          Delete Sub-Category?
        </h2>

        <p className="mb-0 mt-[8px] text-center font-gilroy text-sm font-medium text-gray-600 sm:whitespace-nowrap">
          Are you sure you want to delete this Expenses-Sub-category?
        </p>

        <div className="mt-[24px] flex w-full items-center justify-center gap-[12px]">
          <button data-testid="setting-expenses-cancel-btn"
            type="button"
            disabled={deleteLoading}
            onClick={handleClose}
            className={`flex h-[52px] flex-1 items-center justify-center rounded-lg border-[1px] border-solid border-blue-700 bg-white px-5 font-gilroy text-sm font-semibold text-blue-700 disabled:cursor-not-allowed disabled:opacity-65 sm:max-w-[160px]`}
          >
            Cancel
          </button>

          <button data-testid="setting-expenses-delete-btn"
            type="button"
            disabled={deleteLoading}
            onClick={handleDelete}
            className={`flex h-[52px] flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 font-gilroy text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-65 sm:max-w-[160px]`}
          >
            {deleteLoading ? (
              <>
                <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

DeleteExpenseSubCategory.propTypes = {
  show: PropTypes.bool.isRequired,
  handleClose: PropTypes.func.isRequired,
  deleteItem: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
};

export default DeleteExpenseSubCategory;
