export const initialState = {
  Expences: [],
  message: "",
  getExpensesStatuscode: 0,
  addexpencesStatuscode: 0,
  editexpencesStatuscode: 0,
  alreadycategoryerror: "",
  deleteexpencesStatusCode: 0,
  deleteExpenseCategoryStatusCode: 0,
  deleteExpenseCategoryError: "",
  deleteExpenseSubCategoryStatusCode: 0,
  deleteExpenseSubCategoryError: "",
  Complainttypelist: [],
  getcomplainttypeStatuscode: 0,
  addComplaintSuccessStatusCode: 0,
  alreadytypeerror: "",
  alreadyAssignComplainterror: "",
  deletecomplaintStatuscode: 0,
  addEbbillingUnitStatuscode: 0,
  EBBillingUnitlist: [],
  getebStatuscode: 0,
  getsettingRoleList: [],
  statusCodeForRoleList: 0,
  addRoleSetting: [],
  statusCodeForAddRole: 0,
  editRolePermission: [],
  editStatusCosePermission: 0,
  editSettingRole: [],
  StatusForEditPermission: 0,
  deleteSettingRole: [],
  StatusForDeletePermission: 0,
  StatusForaddSettingUser: 0,
  StatusForEditSettingUser: 0,
  addSettingUser: [],
  addSettingStaffList: [],
  StatusForaddSettingStaffList: 0,
  StatusForNoStaffList: 0,
  emailIdError: "",
  phoneNumError: "",
  ebUnitError: "",
  reportList: [],
  StatusForReport: 0,
  settingGeneralPage: [],
  StatusCodeForSettingGeneral: 0,
  EditStatusCodeForSettingGeneral: 0,
  settingGetGeneralData: [],
  StatusCodeforGetGeneral: 0,
  settingGeneraLPasswordChanges: [],
  StatusCodeforGeneralPassword: 0,
  generalDelete: [],
  statusCodeForGeneralDelete: 0,
  generalEmailError: "",
  generalMobileError: "",
  addRecurringRole: 0,
  checkPassword: [],
  statusCodeForCheckPassword: 0,
  notmatchpass: "",
  conformPassNotmatch: "",
  editComplaintSuccessStatusCode: 0,
  deleteElectricityStatuscode: 0,
  assignedUserRoleStatusCode: 0,
  categoryError: 0,
  errorEbUnitStatusCode: 0,
  errorCompliants: 0,
  errorUser: 0,
  errorRole: 0,
  AddCategoryType: 0,
  roleError: "",
  roleEditError: "",
  generalDeleteError: "",
  upgradePlan: [],
  statusCodeUpgradePlan: 0,
  upgradePlanError: "",
  currentPlanDetails: [],
  statusCodeForCurrentPlanSubcripition: 0,
  toTriggerPDF: false,
  SubscriptionPDF: [],
  SubscriptionPdfSuccess: 0,
  SettingsRecurringAddSuccess: 0,
  FrequencyTypeList: [],
  NotificationTypeList: [],
  FrequncyTypegetSuccessCode: 0,
  NotificationypegetSuccessCode: 0,
  SettingsBillsGetRecurring: [],
  settingsBillsggetRecurrSucesscode: 0,
  settingsAddInvoiceSucesscode: 0,

  planExpired: "",
  SettingsInvoice: [],
  settingsInvoicegetSucesscode: 0,
  settingsInvoicegetErrorStatuscode: 0,
  settingsBillsAddTemplateSucesscode: 0,
  settingsBillsTemplateList: [],
  SettingsBilltemplategetsuccessCode: 0,
  SettingsBilltemplategetErrorCode: 0,
  settingGlobalAddStatusCode: 0,
  FetchGlobal: [],
  statusCodeForSettingFetch: 0,
  getModules: [],
  getModulesSuccessStatusCode: 0,
  ebSettingsChangesStatusCode: 0,
  planList: [],
  statusCodeForPlanList: 0,
  billingRuleError: "",
  editExpencesSubCategoryStatuscode: 0,
  vendorCategorySuccessCode: 0,
  vendorCategoryList: [],
  createVendorCategorySuccessStatus: 0,
  deleteVendorCategorySuccessStatus: 0,
  deleteCategoryError: "",
  updateVendorCategorySuccessStatus: 0,
  errorGlobalSettings: "",
};

const SettingsReducer = (state = initialState, action) => {
  switch (action.type) {
    case "RESET_ALL":
      return initialState;
    case "ERROR_USER":
      return { ...state, errorUser: action.payload.statusCode };
    case "REMOVE_ERROR_USER":
      return { ...state, errorUser: 0 };

    case "ERROR_ROLE":
      return { ...state, errorRole: action.payload.statusCode };
    case "REMOVE_ERROR_ROLE":
      return { ...state, errorRole: 0 };

    case "ROOM_HOSTEL_EB_CHANGE":
      return {
        ...state,
        ebSettingsChangesStatusCode: action.payload.statusCode,
      };
    case "REMOVE_ROOM_HOSTEL_EB_CHANGE":
      return { ...state, ebSettingsChangesStatusCode: 0 };

    case "VENDOR_CATEGORY_LIST_REDUCER":
      return {
        ...state,
        vendorCategorySuccessCode: action.payload.statusCode,
        vendorCategoryList: action.payload.response,
      };
    case "REMOVE_VENDOR_CATEGORY_LIST_REDUCER":
      return {
        ...state,
        vendorCategorySuccessCode: 0,
      };

    case "VENDOR_CATEGORY_REDUCER":
      return {
        ...state,
        createVendorCategorySuccessStatus: action.payload.statusCode,
      };
    case "REMOVE_VENDOR_CATEGORY_REDUCER":
      return {
        ...state,
        createVendorCategorySuccessStatus: 0,
      };
    case "UPDATE_VENDOR_CATEGORY_REDUCER":
      return {
        ...state,
        updateVendorCategorySuccessStatus: action.payload.statusCode,
      };
    case "REMOVE_UPDATE_VENDOR_CATEGORY_REDUCER":
      return {
        ...state,
        updateVendorCategorySuccessStatus: 0,
      };

    case "ALREADY_VENDOR_CATEGORY_ERROR":
      return { ...state, vendorCategoryError: action.payload };
    case "REMOVE_ALREADY_VENDOR_CATEGORY_ERROR":
      return { ...state, vendorCategoryError: "" };

    case "DELETE_VENDOR_CATEGORY_REDUCER":
      return {
        ...state,
        deleteVendorCategorySuccessStatus: action.payload.statusCode,
      };

    case "REMOVE_DELETE_VENDOR_CATEGORY_REDUCER":
      return {
        ...state,
        deleteVendorCategorySuccessStatus: 0,
      };

    case "ASSIGNED_ERROR":
      return {
        ...state,
        assignedUserRoleStatusCode: action.payload.statusCode,
      };

    case "REMOVE_ASSIGNED_ERROR":
      return { ...state, assignedUserRoleStatusCode: 0 };

    case "ERROR_CATEGORY":
      return { ...state, categoryError: action.payload.statusCode };
    case "REMOVE_ERROR_CATEGORY":
      return { ...state, categoryError: 0 };

    case "DELETE_VENDOR_CATEGORY_ERROR":
      return { ...state, deleteCategoryError: action.payload };

    case "REMOVE_DELETE_VENDOR_CATEGORY_ERROR":
      return { ...state, deleteCategoryError: "" };

    case 'ERROR_GLOBAL_SETTINGS':
      return { ...state, errorGlobalSettings: action.payload };
    case 'REMOVE_ERROR_GLOBAL_SETTINGS':
      return { ...state, errorGlobalSettings: "" };


    case "EXPENCES_CATEGORY_LIST":
      return {
        ...state,
        Expences: action.payload.response,
        getExpensesStatuscode: action.payload.statusCode,
      };
    case "CLEAR_GET_EXPENSES_STATUS_CODE":
      return { ...state, getExpensesStatuscode: 0 };
    case "EXPENCES_ADD":
      return {
        ...state,
        message: action.payload.message,
        addexpencesStatuscode: action.payload.statusCode,
        AddCategoryType: action.payload.Type,
      };

    case "CLEAR_TYPE":
      return { ...state, AddCategoryType: 0 };

    case "CLEAR_ADD_EXPENCES_STATUS_CODE":
      return { ...state, addexpencesStatuscode: 0 };

    case "EDIT-EXPENCES-CATEGORY":
      return {
        ...state,
        message: action.payload.message,
        editexpencesStatuscode: action.payload.statusCode,
      };
    case "CLEAR_EDITEXPENCES_CATEGORY_STATUS_CODE":
      return { ...state, editexpencesStatuscode: 0 };
    case "EDIT-EXPENCES-SUB-CATEGORY":
      return {
        ...state,
        editExpencesSubCategoryStatuscode: action.payload.statusCode,
      };
    case "REMOVE-EDIT-EXPENCES-SUB-CATEGORY":
      return { ...state, editExpencesSubCategoryStatuscode: 0 };
    case "DELETE_EXPENCES":
      return { ...state, deleteexpencesStatusCode: action.payload.statusCode };
    case "CLEAR_DELETE_EXPENCES_STATUS_CODE":
      return { ...state, deleteexpencesStatusCode: 0 };
    case "DELETE_EXPENSE_CATEGORY_REDUCER":
      return {
        ...state,
        deleteExpenseCategoryStatusCode: action.payload.statusCode,
      };
    case "REMOVE_DELETE_EXPENSE_CATEGORY_REDUCER":
      return { ...state, deleteExpenseCategoryStatusCode: 0 };
    case "DELETE_EXPENSE_CATEGORY_ERROR":
      return { ...state, deleteExpenseCategoryError: action.payload };
    case "REMOVE_DELETE_EXPENSE_CATEGORY_ERROR":
      return { ...state, deleteExpenseCategoryError: "" };
    case "DELETE_EXPENSE_SUBCATEGORY_REDUCER":
      return {
        ...state,
        deleteExpenseSubCategoryStatusCode: action.payload.statusCode,
      };
    case "REMOVE_DELETE_EXPENSE_SUBCATEGORY_REDUCER":
      return { ...state, deleteExpenseSubCategoryStatusCode: 0 };
    case "DELETE_EXPENSE_SUBCATEGORY_ERROR":
      return { ...state, deleteExpenseSubCategoryError: action.payload };
    case "REMOVE_DELETE_EXPENSE_SUBCATEGORY_ERROR":
      return { ...state, deleteExpenseSubCategoryError: "" };

    case "ALREADY_EXPENCE_CATEGORY_ERROR":
      return { ...state, alreadycategoryerror: action.payload };

    case "CLEAR_ALREADY_EXPENCE_CATEGORY_ERROR":
      return { ...state, alreadycategoryerror: "" };

    case "COMPLAINT_TYPE_LIST":
      return {
        ...state,
        Complainttypelist: action.payload.response || [],
        getcomplainttypeStatuscode: action.payload.statusCode,
      };
    case "CLEAR_GET_COMPLAINTTYPE_STATUS_CODE":
      return { ...state, getcomplainttypeStatuscode: 0 };
    case "COMPLAINT_TYPE_ADD":
      return {
        ...state,
        message: action.payload.message,
        addComplaintSuccessStatusCode: action.payload.statusCode,
      };
    case "CLEAR_ADD_COMPLAINT_STATUS_CODE":
      return { ...state, addComplaintSuccessStatusCode: 0 };

    case "COMPLAINT_TYPE_EDIT":
      return {
        ...state,
        message: action.payload.response,
        editComplaintSuccessStatusCode: action.payload.statusCode,
      };
    case "CLEAR_EDIT_COMPLAINT_STATUS_CODE":
      return { ...state, editComplaintSuccessStatusCode: 0 };

    case "DELETE_COMPLAINT_TYPE":
      return { ...state, deletecomplaintStatuscode: action.payload.statusCode };
    case "CLEAR_DELETE_COMPLAINTTYPE_STATUS_CODE":
      return { ...state, deletecomplaintStatuscode: 0 };

    case "ALREADY_COMPLAINTTYPE_ERROR":
      return { ...state, alreadytypeerror: action.payload };

    case "CLEAR_ALREADY_COMPLAINTTYPE_ERROR":
      return { ...state, alreadytypeerror: "" };

    case "ALREADY_ASSIGNCOMPLAINTTYPE_ERROR":
      return { ...state, alreadyAssignComplainterror: action.payload };

    case "REMOVE_ALREADY_ASSIGNCOMPLAINTTYPE_ERROR":
      return { ...state, alreadyAssignComplainterror: "" };

    case "BILLING_RULE_ERROR":
      return { ...state, billingRuleError: action.payload };
    case "REMOVE_BILLING_RULE_ERROR":
      return { ...state, billingRuleError: "" };

    case "PLAN-EXPIRED":
      return { ...state, planExpired: action.payload };

    case "CLEAR_PLAN-EXPIRED":
      return { ...state, planExpired: "" };

    case "EB_BILLING_UNIT_ADD":
      return {
        ...state,
        // message: action.payload.message,
        addEbbillingUnitStatuscode: action.payload.statusCode,
      };
    case "CLEAR_ADD_EB_BILLING_STATUS_CODE":
      return { ...state, addEbbillingUnitStatuscode: 0 };

    case "ERROR_EB_BILLING_UNIT_LIST":
      return { ...state, errorEbUnitStatusCode: action.payload.statusCode };

    case "REMOVE_ERROR_EB_BILLING_UNIT_LIST":
      return { ...state, errorEbUnitStatusCode: 0 };

    case "ERROR_COMPLIANTS":
      return { ...state, errorCompliants: action.payload.statusCode };
    case "REMOVE_ERROR_COMPLIANTS":
      return { ...state, errorCompliants: 0 };

    case "EB_BILLING_UNIT_LIST":
      return {
        ...state,
        EBBillingUnitlist: action.payload.response,
        getebStatuscode: action.payload.statusCode,
      };
    case "CLEAR_GET_EBBILLINGS_STATUS_CODE":
      return { ...state, getebStatuscode: 0 };
    case "UPDATE_EB_RULE_ERROR":
      return { ...state, ebRuleError: action.payload };
    case "REMOVE_UPDATE_EB_RULE_ERROR":
      return { ...state, ebRuleError: "" };

    case "DELETE_ELECTRICITY":
      return {
        ...state,
        deleteElectricityStatuscode: action.payload.statusCode,
      };
    case "CLEAR_DELETE_ELECTRICITY_STATUS_CODE":
      return { ...state, deleteElectricityStatuscode: 0 };

    case "ROLE_LIST":
      return {
        ...state,
        getsettingRoleList: action.payload.response,
        statusCodeForRoleList: action.payload.statusCode,
      };
    case "CLEAR_ROLE_LIST":
      return { ...state, statusCodeForRoleList: 0 };

    case "ADD_SETTING_ROLE":
      return {
        ...state,
        addRoleSetting: action.payload,
        statusCodeForAddRole: action.payload.statusCode,
      };
    case "CLEAR_ADD_SETTING_ROLE":
      return { ...state, statusCodeForAddRole: 0 };

    case "EDIT_PERMISSION":
      return {
        ...state,
        editRolePermission: action.payload,
        editStatusCosePermission: action.payload.statusCode,
      };
    case "CLEAR_EDIT_PERMISSION":
      return { ...state, editStatusCosePermission: 0 };

    case "EDIT_SETTING_ROLE":
      return {
        ...state,
        editSettingRole: action.payload,
        StatusForEditPermission: action.payload.statusCode,
      };
    case "CLEAR_EDIT_SETTING_ROLE":
      return { ...state, StatusForEditPermission: 0 };

    case "DELETE_SETTING_ROLE":
      return {
        ...state,
        deleteSettingRole: action.payload,
        StatusForDeletePermission: action.payload.statusCode,
      };
    case "CLEAR_DELETE_SETTING_ROLE":
      return { ...state, StatusForDeletePermission: 0 };

    case "ADD_STAFF_USER":
      return {
        ...state,
        addSettingUser: action.payload,
        StatusForaddSettingUser: action.payload.statusCode,
      };
    case "CLEAR_ADD_STAFF_USER":
      return { ...state, StatusForaddSettingUser: 0 };

    case "EDIT_STAFF_USER":
      return {
        ...state,
        StatusForEditSettingUser: action.payload.statusCode,
      };
    case "CLEAR_EDIT_STAFF_USER":
      return { ...state, StatusForEditSettingUser: 0 };

    case "PHONE_NUM_ERROR":
      return { ...state, phoneNumError: action.payload };

    case "CLEAR_PHONE_NUM_ERROR":
      return { ...state, phoneNumError: "" };

    case "EMAIL_ID_ERROR":
      return { ...state, emailIdError: action.payload };

    case "CLEAR_EMAIL_ID_ERROR":
      return { ...state, emailIdError: "" };

    case "USER_STAFF_LIST":
      return {
        ...state,
        addSettingStaffList: action.payload.response,
        StatusForaddSettingStaffList: action.payload.statusCode,
      };

    case "CLEAR_USER_STAFF_LIST":
      return { ...state, StatusForaddSettingStaffList: 0 };

    case "NO_USER_STAFF_LIST_ERROR":
      return {
        ...state,
        StatusForNoStaffList: action.payload.statusCode,
      };

    case "CLEAR_NO_USER_STAFF_LIST_ERROR":
      return { ...state, StatusForNoStaffList: 0 };

    case "GET_MODULES":
      return {
        ...state,
        getModules: action.payload.response,
        getModulesSuccessStatusCode: action.payload.statusCode,
      };
    case "REMOVE_GET_MODULES_STATUS_CODE":
      return { ...state, getModulesSuccessStatusCode: 0 };

    case "EB_UNIT_ERROR":
      return { ...state, ebUnitError: action.payload };

    case "CLEAR_EB_UNIT_ERROR":
      return { ...state, ebUnitError: "" };

    case "REPORT_LIST":
      return {
        ...state,
        reportList: action.payload,
        StatusForReport: action.payload.statusCode,
      };
    case "CLEAR_REPORT_LIST":
      return { ...state, StatusForReport: 0 };

    case "SETTING_GENERAL_ADD":
      return {
        ...state,
        settingGeneralPage: action.payload.response,
        StatusCodeForSettingGeneral: action.payload.statusCode,
      };
    case "CLEAR_SETTING_GENERAL_ADD":
      return { ...state, StatusCodeForSettingGeneral: 0 };

    case "GENERAL_EMAIL_ERROR":
      return { ...state, generalEmailError: action.payload };

    case "CLEAR_GENERAL_EMAIL_ERROR":
      return { ...state, generalEmailError: "" };

    case "MOBILE_ERROR":
      return { ...state, generalMobileError: action.payload };

    case "CLEAR_MOBILE_ERROR":
      return { ...state, generalMobileError: "" };

    case "SETTING_EDIT_GENERAL":
      return {
        ...state,
        EditStatusCodeForSettingGeneral: action.payload.statusCode,
      };
    case "CLEAR_SETTING_EDIT_GENERAL":
      return { ...state, EditStatusCodeForSettingGeneral: 0 };

    case "GET_ALL_GENERAL":
      return {
        ...state,
        settingGetGeneralData: action.payload.response || [],
        StatusCodeforGetGeneral: action.payload.statusCode,
      };
    case "CLEAR_GET_ALL_GENERAL":
      return { ...state, StatusCodeforGetGeneral: 0 };

    case "GENERAL_PASSWORD_CHANGES":
      return {
        ...state,
        settingGeneraLPasswordChanges: action.payload.response,
        StatusCodeforGeneralPassword: action.payload.statusCode,
      };
    case "CLEAR_GENERAL_PASSWORD_CHANGES":
      return { ...state, StatusCodeforGeneralPassword: 0 };

    case "GENERAL_PASSWORD_CHECK":
      return {
        ...state,
        checkPassword: action.payload.response,
        statusCodeForCheckPassword: action.payload.statusCode,
      };
    case "CLEAR_GENERAL_PASSWORD_CHECK":
      return { ...state, statusCodeForCheckPassword: 0 };

    case "DELETE_GENERAL_ERROR":
      return { ...state, generalDeleteError: action.payload };

    case "CLEAR_DELETE_GENERAL_ERROR":
      return { ...state, generalDeleteError: "" };

    case "PASSWORD_ERROR":
      return { ...state, notmatchpass: action.payload };

    case "CLEAR_PASSWORD_ERROR":
      return { ...state, notmatchpass: "" };

    case "CONFORM_PASSWORD_MATCHES":
      return { ...state, conformPassNotmatch: action.payload };

    case "CLEAR_CONFORM_PASSWORD_MATCHES":
      return { ...state, conformPassNotmatch: "" };

    case "DELETE_GENERAL":
      return {
        ...state,
        generalDelete: action.payload,
        statusCodeForGeneralDelete: action.payload.statusCode,
      };
    case "CLEAR_DELETE_GENERAL":
      return { ...state, statusCodeForGeneralDelete: 0 };
    case "RECURRING_ROLE":
      return { ...state, addRecurringRole: action.payload.statusCode };

    case "REMOVE_RECURRING_ROLE":
      return { ...state, addRecurringRole: 0 };

    case "ROLE_ERROR":
      return { ...state, roleError: action.payload };

    case "CLEAR_ROLE_ERROR":
      return { ...state, roleError: "" };

    case "ROLE_EDIT_ERROR":
      return { ...state, roleEditError: action.payload };

    case "CLEAR_ROLE_EDIT_ERROR":
      return { ...state, roleEditError: "" };

    case "UPGRADE_PLAN_REDUCER":
      return {
        ...state,
        upgradePlan: action.payload.response,
        statusCodeUpgradePlan: action.payload.statusCode,
      };
    case "CLEAR_UPGRADE_PLAN_REDUCER":
      return { ...state, statusCodeUpgradePlan: 0 };

    case "UPGRADE_PLAN_ERROR":
      return { ...state, upgradePlanError: action.payload };
    case "REMOVE_UPGRADE_PLAN_ERROR":
      return { ...state, upgradePlanError: "" };

    case "CURRENT_PLAN_REDUCER":
      return {
        ...state,
        currentPlanDetails: action.payload.response,
        statusCodeForCurrentPlanSubcripition: action.payload.statusCode,
      };
    case "CLEAR_CURRENT_PLAN_REDUCER":
      return { ...state, statusCodeForCurrentPlanSubcripition: 0 };

    case "NEW_PLAN_LIST":
      return {
        ...state,
        planList: action.payload.response,
        statusCodeForPlanList: action.payload.statusCode,
      };
    case "REMOVE_NEW_PLAN_LIST":
      return {
        ...state,
        statusCodeForPlanList: 0,
      };

    case "SUBSCRIPTION_PDF":
      return {
        ...state,
        SubscriptionPDF: action.payload.response,
        SubscriptionPdfSuccess: action.payload.statusCode,
        toTriggerPDF: false,
      };
    case "CLEAR_SUBSCRIPTION_PDF_STATUS_CODE":
      return { ...state, SubscriptionPdfSuccess: 0 };

    case "SETTINGSADDRECURRING":
      return {
        ...state,
        SettingsRecurringAddSuccess: action.payload.statusCode,
      };
    case "CLEAR_SETTINGSADDRECURRING_STATUS_CODE":
      return { ...state, SettingsRecurringAddSuccess: 0 };

    case "FREQUENCYTYPESLIST":
      return {
        ...state,
        FrequencyTypeList: action.payload.response,
        FrequncyTypegetSuccessCode: action.payload.statusCode,
      };
    case "CLEAR_FREQUENCYTYPESLIST_STATUS_CODE":
      return { ...state, FrequncyTypegetSuccessCode: 0 };

    case "NOTIFICATIONTYPESLIST":
      return {
        ...state,
        NotificationTypeList: action.payload.response,
        NotificationypegetSuccessCode: action.payload.statusCode,
      };
    case "CLEAR_NOTIFICATIONTYPESLIST_STATUS_CODE":
      return { ...state, NotificationypegetSuccessCode: 0 };

    case "SETTINGSGETRECURRING":
      return {
        ...state,
        SettingsBillsGetRecurring: action.payload.response,
        settingsBillsggetRecurrSucesscode: action.payload.statusCode,
      };
    case "CLEAR_SETTINGSGETRECURRING_STATUS_CODE":
      return { ...state, settingsBillsggetRecurrSucesscode: 0 };

    case "ADDINVOICE_SETTINGS":
      return {
        ...state,
        settingsAddInvoiceSucesscode: action.payload.statusCode,
      };
    case "CLEAR_ADDINVOICE_SETTINGS_STATUS_CODE":
      return { ...state, settingsAddInvoiceSucesscode: 0 };

    case "SETTINGSGETINVOICE":
      return {
        ...state,
        SettingsInvoice: action.payload.response,
        settingsInvoicegetSucesscode: action.payload.statusCode,
      };
    case "CLEAR_SETTINGSGETINVOICE_STATUS_CODE":
      return { ...state, settingsInvoicegetSucesscode: 0 };

    case "ERROR_SETTINGS_GETINVOICE":
      return {
        ...state,
        settingsInvoicegetErrorStatuscode: action.payload.statusCode,
      };
    case "CLEAR_ERROR_SETTINGS_GETINVOICE_STATUS_CODE":
      return { ...state, settingsInvoicegetErrorStatuscode: 0 };

    case "RECURRINGOFF":
      return { ...state, RecurringOffStatusCode: action.payload.statusCode };
    case "REMOVE_RECURRINGOFF":
      return { ...state, RecurringOffStatusCode: 0 };

    case "ADD_GLOBAL_SETTINGS":
      return {
        ...state,
        settingGlobalAddStatusCode: action.payload.statusCode,
      };
    case "CLEAR_ADD_GLOBAL_SETTINGS":
      return { ...state, settingGlobalAddStatusCode: 0 };

    case "GET_GLOBAL_SETTING":
      return {
        ...state,
        FetchGlobal: action.payload.response,
        statusCodeForSettingFetch: action.payload.statusCode,
      };
    case "CLEAR_GET_GLOBAL_SETTING":
      return { ...state, statusCodeForSettingFetch: 0 };

    case "ADD-BILLS-TEMPLATE":
      return {
        ...state,
        settingsBillsAddTemplateSucesscode: action.payload.statusCode,
      };
    case "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE":
      return { ...state, settingsBillsAddTemplateSucesscode: 0 };

    case "GET_TEMPLATELIST":
      return {
        ...state,
        settingsBillsTemplateList: action.payload.response,
        SettingsBilltemplategetsuccessCode: action.payload.statusCode,
      };
    case "CLEAR_GET_TEMPLATELIST_STATUS_CODE":
      return { ...state, SettingsBilltemplategetsuccessCode: 0 };

    case "ERROR_TEMPLATELIST":
      return {
        ...state,
        SettingsBilltemplategetErrorCode: action.payload.statusCode,
      };
    case "CLEAR_ERROR_TEMPLATELIST_STATUS_CODE":
      return { ...state, SettingsBilltemplategetErrorCode: 0 };

    default:
      return state;
  }
};
export default SettingsReducer;
