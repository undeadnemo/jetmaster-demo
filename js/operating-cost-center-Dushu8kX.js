import { Mn as _createElementVNode, bn as _vModelSelect, wr as _withDirectives, Rn as _createTextVNode, or as _openBlock, Fn as _createElementBlock, Pn as _createCommentVNode, Ur as _unref, zn as _createVNode, xn as _vModelText, Cn as _withKeys, ti as _toDisplayString, Qr as _normalizeClass, cr as _renderList, En as _Fragment } from "../jse/index-index-DpjFkmcz.js"

const _hoisted_1 = {
  class: "cost-page sj-mission-control sj26-page",
  "data-starjet-theme": "mission-control-dark"
}
const _hoisted_2 = { class: "page-head" }
const _hoisted_3 = { class: "head-actions" }
const _hoisted_4 = { key: 0 }
const _hoisted_5 = ["href"]
const _hoisted_6 = {
  class: "filter-workbench sj26-filter-card",
  "aria-label": "成本筛选"
}
const _hoisted_7 = { class: "filter-toolbar" }
const _hoisted_8 = { class: "search-field" }
const _hoisted_9 = { class: "period-field" }
const _hoisted_10 = { class: "filter-actions" }
const _hoisted_11 = ["aria-expanded"]
const _hoisted_12 = {
  key: 0,
  class: "data"
}
const _hoisted_13 = ["disabled"]
const _hoisted_14 = {
  key: 0,
  class: "filter-advanced"
}
const _hoisted_15 = { key: 0 }
const _hoisted_16 = { key: 1 }
const _hoisted_17 = ["onUpdate:modelValue"]
const _hoisted_18 = ["value"]
const _hoisted_19 = ["aria-busy"]
const _hoisted_20 = {
  key: 0,
  class: "empty",
  role: "alert"
}
const _hoisted_21 = {
  key: 1,
  class: "empty"
}
const _hoisted_22 = {
  key: 2,
  class: "table-scroll"
}
const _hoisted_23 = { class: "sj26-table" }
const _hoisted_24 = { key: 0 }
const _hoisted_25 = { key: 1 }
const _hoisted_26 = {
  key: 3,
  class: "pagination"
}
const _hoisted_27 = ["disabled"]
const _hoisted_28 = ["disabled"]
const _hoisted_29 = ["disabled"]

import { Pr as ref, jn as computed, rr as onMounted, Qn as onActivated } from "../jse/index-index-DpjFkmcz.js";
import { ln as createIconifyIcon } from "../jse/index-index-DpjFkmcz.js";
import { i as requestClient } from "./request-D9ykIiNp.js";


export default Object.assign({__scopeId:"data-v-d1b36a73",name:'OperatingCostCenter'}, {
  setup(__props) {

// 付款页保存的金额以分为单位。只读同源演示库，不加载原件预览或创建示例单据。
async function paidApplications() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('jetmaster-demo-payment-v3', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('apps', {keyPath:'id'});
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const cursor = db.transaction('apps').objectStore('apps').openCursor();
      const paid = [];
      cursor.onerror = () => reject(cursor.error);
      cursor.onsuccess = () => {
        const entry = cursor.result;
        if (!entry) return resolve(paid);
        const app = entry.value;
        if (app.status === '已付款') paid.push(app);
        entry.continue();
      };
      db.close();
    };
  });
}

const beijingDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'});
function applicationDay(time) {
  return time ? beijingDay.format(new Date(time)) : '';
}

function completedCosts(documents, payments, reimbursements) {
  // 同一来源有明细时覆盖审批摘要，避免同时累计申请总额和费用行。
  const groups = new Map();
  for (const d of documents) {
    if (d.status !== 'APPROVED' || !['PAYMENT','REIMBURSEMENT'].includes(d.documentType)) continue;
    groups.set(d.documentNo, [{
      no:d.documentNo, source:d.documentType==='PAYMENT'?'付款申请':'费用报销',
      title:d.title, item:d.title, date:applicationDay(d.submittedAt),
      supplier:d.counterparty, applicant:d.applicant, currency:d.currency, amount:d.amount,
    }]);
  }
  for (const app of payments) {
    const no='B'+String(parseInt(app.id.slice(0,8),16)%100000000).padStart(8,'0');
    const rows=[];
    for (const bill of app.items) {
      const common={no,source:'付款申请',title:app.title,applicant:app.applicant,
        supplier:bill.issuer||app.supplier||app.payee,date:app.applicationDate,
        currency:bill.currency||(bill.fuel?'USD':'CNY'),bill:bill.number||bill.no};
      const lines=bill.lines||[];
      if (!lines.length && bill.total!=null) rows.push({...common,item:bill.label||app.title,amount:(bill.total/100).toFixed(2)});
      for (const l of lines) rows.push({...common,item:l.raw,subject:l.subj,amount:(l.amt/100).toFixed(2),
        type:l.type,owner:l.owner,rule:l.rule,businessDate:l.owner?.match(/^\d{4}-\d\d-\d\d/)?.[0]||bill.date});
    }
    if(rows.length) groups.set(no,rows);
  }
  for (const {document:d,items} of reimbursements) {
    if(d.status!=='APPROVED'||!items?.length) continue;
    groups.set(d.id,items.map(l=>({no:d.id,source:'费用报销',title:d.title,item:l.productName||l.category,
      subject:l.category,date:d.reimbursementDate,businessDate:l.expenseDate,applicant:d.applicantName,
      currency:l.currency,amount:l.amount})));
  }
  return [...groups.values()].flat().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
}

function exportCosts(columns,rows) {
  const cell = value => {
    const text=String(value??'');
    const prefix=/^\s*[=+@-]/.test(text)&&!/^[-+]?\d+(\.\d+)?$/.test(text)?"'":'';
    return '"'+prefix+text.replaceAll('"','""')+'"';
  };
  const data=[Object.values(columns), ...rows.map(row=>Object.keys(columns).map(key=>row[key]))];
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+data.map(row=>row.map(cell).join(',')).join('\r\n'));
}

const DownloadIcon=createIconifyIcon('lucide:download'),SearchIcon=createIconifyIcon('lucide:search');
const FilterIcon=createIconifyIcon('lucide:list-filter'),XIcon=createIconifyIcon('lucide:x');
const filters=ref({}),applied=ref({}),filterOpen=ref(false),busy=ref(false),error=ref('');
const costs=ref([]),size=ref(20),page=ref(1),role=ref('finance');
const fields={no:'来源单据',source:'成本来源',title:'申请标题',item:'费用名称',subject:'费用科目',date:'申请日期',
  currency:'币种',amount:'金额',supplier:'供应商 / 收款方',applicant:'申请人',bill:'账单编号',businessDate:'业务日期',
  type:'归集类型',owner:'归集对象',rule:'结算规则'};
const columns=computed(()=>Object.fromEntries(Object.entries(fields).filter(([key])=>
  (role.value!=='applicant'||key!=='rule') && (['no','source','item','date','currency','amount','supplier'].includes(key)
    ||costs.value.some(row=>row[key]&&(key!=='title'||row.title!==row.item))))));
const choices=computed(()=>Object.keys(columns.value).filter(key=>['source','subject','currency','supplier','type','rule'].includes(key)));
const activeFilterCount=computed(()=>[...choices.value,'start','end'].filter(key=>filters.value[key]).length);
const hasFilter=computed(()=>Object.values(applied.value).some(Boolean));
const filtered=computed(()=>costs.value.filter(row=>{
  const q=applied.value;
  return (!q.from||row.date>=q.from)&&(!q.to||row.date<=q.to)
    && (!q.start||row.businessDate>=q.start)&&(!q.end||row.businessDate<=q.end)
    && choices.value.every(key=>!q[key]||row[key]===q[key])
    && (!q.keyword||Object.keys(columns.value).some(key=>String(row[key]??'').toLowerCase().includes(q.keyword.trim().toLowerCase())));
}));
const total=computed(()=>filtered.value.length);
const pages=computed(()=>Math.max(1,Math.ceil(total.value/size.value)));
const rows=computed(()=>filtered.value.slice((page.value-1)*size.value,page.value*size.value));
function changePage(value){page.value=value}
async function loadCosts(){
  if(busy.value)return;
  busy.value=true;
  error.value='';
  try{
    const documents=[];
    let result, current=1;
    do {
      result=await requestClient.get('/workflow/center',{params:{tab:'DONE',status:'APPROVED',page:current++,size:100}});
      documents.push(...result.rows);
    }while(result.rows.length&&documents.length<result.total);
    const reimbursements=JSON.parse(sessionStorage.getItem('soc:reimbursement-preview:1')||'[]');
    costs.value=completedCosts(documents,await paidApplications(),reimbursements);
    page.value=Math.min(page.value,pages.value);
  }catch{
    costs.value=[];
    error.value='读取已完成申请失败';
  }finally{busy.value=false}
}
function queryCosts(){applied.value={...filters.value};page.value=1;loadCosts()}
function resetFilters(){filters.value={};queryCosts()}

onMounted(loadCosts);
onActivated(loadCosts);

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("main", _hoisted_1, [
    _createElementVNode("header", _hoisted_2, [
      _cache[14] || (_cache[14] = _createElementVNode("div", null, [
        _createElementVNode("h1", null, "成本中心"),
        _createElementVNode("span", null, "已通过的付款与报销申请，按费用明细列示，无明细时显示申请总额")
      ], -1 /* CACHED */)),
      _createElementVNode("div", _hoisted_3, [
        (costs.value.some(row=>row.rule))
          ? (_openBlock(), _createElementBlock("label", _hoisted_4, [
              _cache[12] || (_cache[12] = _createTextVNode("当前视角", -1 /* CACHED */)),
              _withDirectives(_createElementVNode("select", {
                "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((role).value = $event)),
                onChange: resetFilters
              }, [...(_cache[11] || (_cache[11] = [
                _createElementVNode("option", { value: "finance" }, "财务", -1 /* CACHED */),
                _createElementVNode("option", { value: "manager" }, "客户经理", -1 /* CACHED */),
                _createElementVNode("option", { value: "applicant" }, "申请人", -1 /* CACHED */)
              ]))], 544 /* NEED_HYDRATION, NEED_PATCH */), [
                [_vModelSelect, role.value]
              ])
            ]))
          : _createCommentVNode("v-if", true),
        (total.value && !busy.value)
          ? (_openBlock(), _createElementBlock("a", {
              key: 1,
              download: "JetMaster-成本明细.csv",
              class: "primary",
              href: exportCosts(columns.value,filtered.value)
            }, [
              _createVNode(_unref(DownloadIcon)),
              _cache[13] || (_cache[13] = _createTextVNode("导出明细", -1 /* CACHED */))
            ], 8 /* PROPS */, _hoisted_5))
          : _createCommentVNode("v-if", true)
      ])
    ]),
    _createElementVNode("section", _hoisted_6, [
      _createElementVNode("div", _hoisted_7, [
        _createElementVNode("label", _hoisted_8, [
          _cache[15] || (_cache[15] = _createElementVNode("span", null, "模糊检索", -1 /* CACHED */)),
          _createElementVNode("div", null, [
            _createVNode(_unref(SearchIcon)),
            _withDirectives(_createElementVNode("input", {
              "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((filters.value.keyword) = $event)),
              maxlength: "100",
              onKeyup: _withKeys(queryCosts, ["enter"]),
              placeholder: "单号、费用、供应商或申请人"
            }, null, 544 /* NEED_HYDRATION, NEED_PATCH */), [
              [_vModelText, filters.value.keyword]
            ])
          ])
        ]),
        _createElementVNode("label", _hoisted_9, [
          _cache[17] || (_cache[17] = _createElementVNode("span", null, "申请日期", -1 /* CACHED */)),
          _createElementVNode("div", null, [
            _withDirectives(_createElementVNode("input", {
              "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((filters.value.from) = $event)),
              "aria-label": "申请日期开始",
              type: "date"
            }, null, 512 /* NEED_PATCH */), [
              [_vModelText, filters.value.from]
            ]),
            _cache[16] || (_cache[16] = _createElementVNode("i", null, "至", -1 /* CACHED */)),
            _withDirectives(_createElementVNode("input", {
              "onUpdate:modelValue": _cache[3] || (_cache[3] = $event => ((filters.value.to) = $event)),
              "aria-label": "申请日期结束",
              type: "date"
            }, null, 512 /* NEED_PATCH */), [
              [_vModelText, filters.value.to]
            ])
          ])
        ]),
        _createElementVNode("div", _hoisted_10, [
          _createElementVNode("button", {
            class: _normalizeClass(['filter-trigger', { active: filterOpen.value }]),
            "aria-expanded": filterOpen.value,
            type: "button",
            onClick: _cache[4] || (_cache[4] = $event => (filterOpen.value = !filterOpen.value))
          }, [
            _createVNode(_unref(FilterIcon)),
            _cache[18] || (_cache[18] = _createTextVNode("筛选条件 ", -1 /* CACHED */)),
            (activeFilterCount.value)
              ? (_openBlock(), _createElementBlock("b", _hoisted_12, _toDisplayString(activeFilterCount.value), 1 /* TEXT */))
              : _createCommentVNode("v-if", true)
          ], 10 /* CLASS, PROPS */, _hoisted_11),
          (hasFilter.value)
            ? (_openBlock(), _createElementBlock("button", {
                key: 0,
                class: "reset",
                type: "button",
                onClick: resetFilters
              }, [
                _createVNode(_unref(XIcon)),
                _cache[19] || (_cache[19] = _createTextVNode("清除", -1 /* CACHED */))
              ]))
            : _createCommentVNode("v-if", true),
          _createElementVNode("button", {
            class: "primary",
            disabled: busy.value,
            type: "button",
            onClick: queryCosts
          }, " 查询 ", 8 /* PROPS */, _hoisted_13)
        ])
      ]),
      (filterOpen.value)
        ? (_openBlock(), _createElementBlock("div", _hoisted_14, [
            (columns.value.businessDate)
              ? (_openBlock(), _createElementBlock("label", _hoisted_15, [
                  _cache[20] || (_cache[20] = _createElementVNode("span", null, "业务日期开始", -1 /* CACHED */)),
                  _withDirectives(_createElementVNode("input", {
                    type: "date",
                    "onUpdate:modelValue": _cache[5] || (_cache[5] = $event => ((filters.value.start) = $event))
                  }, null, 512 /* NEED_PATCH */), [
                    [_vModelText, filters.value.start]
                  ])
                ]))
              : _createCommentVNode("v-if", true),
            (columns.value.businessDate)
              ? (_openBlock(), _createElementBlock("label", _hoisted_16, [
                  _cache[21] || (_cache[21] = _createElementVNode("span", null, "业务日期结束", -1 /* CACHED */)),
                  _withDirectives(_createElementVNode("input", {
                    type: "date",
                    "onUpdate:modelValue": _cache[6] || (_cache[6] = $event => ((filters.value.end) = $event))
                  }, null, 512 /* NEED_PATCH */), [
                    [_vModelText, filters.value.end]
                  ])
                ]))
              : _createCommentVNode("v-if", true),
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(choices.value, (key) => {
              return (_openBlock(), _createElementBlock("label", { key: key }, [
                _createElementVNode("span", null, _toDisplayString(columns.value[key]), 1 /* TEXT */),
                _withDirectives(_createElementVNode("select", {
                  "onUpdate:modelValue": $event => ((filters.value[key]) = $event)
                }, [
                  _cache[22] || (_cache[22] = _createElementVNode("option", { value: undefined }, "全部", -1 /* CACHED */)),
                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList([...new Set(costs.value.map(row=>row[key]).filter(Boolean))], (value) => {
                    return (_openBlock(), _createElementBlock("option", {
                      key: value,
                      value: value
                    }, _toDisplayString(value), 9 /* TEXT, PROPS */, _hoisted_18))
                  }), 128 /* KEYED_FRAGMENT */))
                ], 8 /* PROPS */, _hoisted_17), [
                  [_vModelSelect, filters.value[key]]
                ])
              ]))
            }), 128 /* KEYED_FRAGMENT */))
          ]))
        : _createCommentVNode("v-if", true)
    ]),
    _createElementVNode("section", {
      class: "table-panel sj26-table-card",
      "aria-busy": busy.value
    }, [
      _createElementVNode("header", null, [
        _createElementVNode("div", null, [
          _createElementVNode("h2", null, _toDisplayString(hasFilter.value?'当前组合筛选 · 成本明细':'全部成本 · 明细'), 1 /* TEXT */)
        ]),
        _createElementVNode("span", null, _toDisplayString(total.value) + " 条", 1 /* TEXT */)
      ]),
      (error.value)
        ? (_openBlock(), _createElementBlock("div", _hoisted_20, [
            _createTextVNode(_toDisplayString(error.value) + " ", 1 /* TEXT */),
            _createElementVNode("button", { onClick: loadCosts }, "重试")
          ]))
        : (!total.value)
          ? (_openBlock(), _createElementBlock("div", _hoisted_21, _toDisplayString(busy.value?'加载中…':hasFilter.value?'没有符合条件的成本明细':'暂无已完成的申请'), 1 /* TEXT */))
          : (_openBlock(), _createElementBlock("div", _hoisted_22, [
              _createElementVNode("table", _hoisted_23, [
                _createElementVNode("thead", null, [
                  _createElementVNode("tr", null, [
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(columns.value, (label, key) => {
                      return (_openBlock(), _createElementBlock("th", {
                        key: key,
                        class: _normalizeClass({money:key==='amount'})
                      }, _toDisplayString(label), 3 /* TEXT, CLASS */))
                    }), 128 /* KEYED_FRAGMENT */))
                  ])
                ]),
                _createElementVNode("tbody", null, [
                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(rows.value, (row, index) => {
                    return (_openBlock(), _createElementBlock("tr", { key: index }, [
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(columns.value, (label, key) => {
                        return (_openBlock(), _createElementBlock("td", {
                          key: key,
                          class: _normalizeClass({money:key==='amount'})
                        }, [
                          (key==='no')
                            ? (_openBlock(), _createElementBlock("strong", _hoisted_24, _toDisplayString(row.no), 1 /* TEXT */))
                            : (key==='amount')
                              ? (_openBlock(), _createElementBlock("strong", _hoisted_25, _toDisplayString(Number(row.amount).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})), 1 /* TEXT */))
                              : (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                                  _createTextVNode(_toDisplayString(row[key]||'—'), 1 /* TEXT */)
                                ], 64 /* STABLE_FRAGMENT */))
                        ], 2 /* CLASS */))
                      }), 128 /* KEYED_FRAGMENT */))
                    ]))
                  }), 128 /* KEYED_FRAGMENT */))
                ])
              ])
            ])),
      (total.value)
        ? (_openBlock(), _createElementBlock("footer", _hoisted_26, [
            _createElementVNode("span", null, "第 " + _toDisplayString(page.value) + " / " + _toDisplayString(pages.value) + " 页", 1 /* TEXT */),
            _createElementVNode("label", null, [
              _cache[24] || (_cache[24] = _createTextVNode("每页", -1 /* CACHED */)),
              _withDirectives(_createElementVNode("select", {
                "onUpdate:modelValue": _cache[7] || (_cache[7] = $event => ((size).value = $event)),
                disabled: busy.value,
                onChange: _cache[8] || (_cache[8] = $event => (changePage(1)))
              }, [...(_cache[23] || (_cache[23] = [
                _createElementVNode("option", { value: 20 }, "20 条", -1 /* CACHED */),
                _createElementVNode("option", { value: 50 }, "50 条", -1 /* CACHED */),
                _createElementVNode("option", { value: 100 }, "100 条", -1 /* CACHED */)
              ]))], 40 /* PROPS, NEED_HYDRATION */, _hoisted_27), [
                [
                  _vModelSelect,
                  size.value,
                  void 0,
                  { number: true }
                ]
              ])
            ]),
            _createElementVNode("button", {
              disabled: busy.value || page.value <= 1,
              type: "button",
              onClick: _cache[9] || (_cache[9] = $event => (changePage(page.value - 1)))
            }, " 上一页", 8 /* PROPS */, _hoisted_28),
            _createElementVNode("button", {
              disabled: busy.value || page.value >= pages.value,
              type: "button",
              onClick: _cache[10] || (_cache[10] = $event => (changePage(page.value + 1)))
            }, " 下一页 ", 8 /* PROPS */, _hoisted_29)
          ]))
        : _createCommentVNode("v-if", true)
    ], 8 /* PROPS */, _hoisted_19)
  ]))
}
}

})