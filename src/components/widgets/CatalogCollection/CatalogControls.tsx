"use client";

import {useState, useTransition} from "react";
import {Popup} from "@/components/shared/Popup/Popup";
import {useDisclosure} from "@/components/shared/useDisclosure";
import {useRouter} from "@/i18n/navigation";
import {catalogQueryParams, type CatalogQuery, type CatalogSort} from "@/content/catalogQuery";
import type {CollectionId} from "@/content/catalogCollections";
import type {ProductCategory} from "@/content/types/product";
import styles from "./CatalogControls.module.css";

type Labels = {filter:string; sort:string; sortPriceAsc:string; sortPriceDesc:string; sortNewest:string; sortName:string; apply:string; reset:string; closeFilter:string; categoriesLabel:string; priceLabel:string; priceFrom:string; priceTo:string; priceError:string; updating:string; bouquets:string; balloons:string; gifts:string};
type Option = {id:CollectionId; category:ProductCategory; title:string};
const sorts: CatalogSort[] = ["price-asc", "price-desc", "newest", "name-asc"];
const euro = (value: number | undefined) => value === undefined ? "" : `${Math.floor(value / 100)}.${String(value % 100).padStart(2, "0")}`;
function cents(value: string): number | undefined | null {
  if (!value) return undefined;
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const digits = (whole + fraction.padEnd(2,"0")).replace(/^0+/, "") || "0";
  const max = String(Number.MAX_SAFE_INTEGER);
  return digits.length > max.length || (digits.length === max.length && digits > max) ? null : Number(digits);
}
export function CatalogControls({labels, query, options, priceDomain}: {labels:Labels; query:CatalogQuery; options:Option[]; priceDomain:{min:number; max:number} | null}) {
  const {open, setOpen, rootRef, triggerRef, panelId, onKeyDown, ready} = useDisclosure();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState<CollectionId[]>([]);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [error, setError] = useState(false);
  const sortLabels: Record<CatalogSort,string> = {"price-asc":labels.sortPriceAsc,"price-desc":labels.sortPriceDesc,newest:labels.sortNewest,"name-asc":labels.sortName};
  const low = cents(min), high = cents(max);
  const showRanges = priceDomain && low !== null && high !== null &&
    (low === undefined || (low >= priceDomain.min && low <= priceDomain.max)) &&
    (high === undefined || (high >= priceDomain.min && high <= priceDomain.max));
  function navigate(next: CatalogQuery) {
    startTransition(() => router.push({pathname:"/catalog", query:catalogQueryParams(next)}, {scroll:false}));
  }
  function openChange(open: boolean) {
    if (open) {
      setSelected(query.filters.collections ?? (query.filters.collection ? [query.filters.collection] : []));
      setMin(euro(query.filters.minPrice)); setMax(euro(query.filters.maxPrice)); setError(false);
    }
    setModal(open);
  }
  function apply() {
    const low = cents(min), high = cents(max);
    if (low === null || high === null || (low !== undefined && high !== undefined && low > high)) {setError(true); return;}
    navigate({...query, filters: { category: query.filters.category, ...(selected.length ? {collections:selected} : {}), minPrice:low, maxPrice:high}});
    setModal(false);
  }
  return <div className={styles.controls}>
    <div className={styles.sortRoot} ref={rootRef} onKeyDown={onKeyDown}>
      <button type="button" className={styles.button} ref={triggerRef} aria-expanded={open} aria-controls={panelId} disabled={!ready || pending} onClick={() => setOpen(!open)}>{labels.sort}: {sortLabels[query.sort]} ▾</button>
      {open && <fieldset className={styles.sortPanel} id={panelId}><legend>{labels.sort}</legend>{sorts.map(sort => <label key={sort}><input type="radio" name="catalog-sort" checked={sort === query.sort} onChange={() => {setOpen(false); navigate({...query, sort}); triggerRef.current?.focus();}} />{sortLabels[sort]}</label>)}</fieldset>}
    </div>
    <Popup title={labels.filter} closeLabel={labels.closeFilter} open={modal} onOpenChange={openChange} className={styles.modal} overlayClassName={styles.overlay} trigger={<button type="button" className={styles.button} disabled={pending} data-testid="catalog-filter">{labels.filter}</button>}>
      <div className={styles.body}>
        <div className={styles.collectionGroups}>
          {(["bouquets", "balloons", "gifts"] as const)
            .filter(category =>
              !query.filters.category ||
              query.filters.category === category
            )
            .map(category => {
              const items = options.filter(
                option => option.category === category
              );
              const count = items.filter(
                option => selected.includes(option.id)
              ).length;

              if (!items.length) return null;

              return (
                <details key={category} className={styles.accordion}>
                  <summary>
                    {labels[category]}{count ? ` (${count})` : ""}
                  </summary>
                  <fieldset className={styles.collections}>
                    <legend className={styles.hiddenLegend}>
                      {labels[category]}
                    </legend>
                    {items.map(option => (
                      <label key={option.id}>
                        <input
                          type="checkbox"
                          checked={selected.includes(option.id)}
                          onChange={event =>
                            setSelected(event.target.checked
                              ? [...selected, option.id]
                              : selected.filter(id => id !== option.id))
                          }
                        />
                        {option.title}
                      </label>
                    ))}
                  </fieldset>
                </details>
              );
            })}
        </div>
        <fieldset className={styles.price}><legend>{labels.priceLabel}</legend><label>{labels.priceFrom}<input type="text" inputMode="decimal" data-testid="catalog-price-from" value={min} onChange={event => setMin(event.target.value)} aria-invalid={error} aria-describedby={error ? "catalog-price-error" : undefined}/></label><label>{labels.priceTo}<input type="text" inputMode="decimal" data-testid="catalog-price-to" value={max} onChange={event => setMax(event.target.value)} aria-invalid={error} aria-describedby={error ? "catalog-price-error" : undefined}/></label></fieldset>
        {showRanges && <div className={styles.ranges}>
          <input type="range" aria-label={`${labels.priceLabel} ${labels.priceFrom}`} min={priceDomain.min} max={priceDomain.max} step={1} value={low ?? priceDomain.min} aria-valuetext={`€${euro(low ?? priceDomain.min)}`} onChange={event => setMin(euro(Number(event.target.value)))} />
          <input type="range" aria-label={`${labels.priceLabel} ${labels.priceTo}`} min={priceDomain.min} max={priceDomain.max} step={1} value={high ?? priceDomain.max} aria-valuetext={`€${euro(high ?? priceDomain.max)}`} onChange={event => setMax(euro(Number(event.target.value)))} />
        </div>}
        {error && <p id="catalog-price-error" role="alert" data-testid="catalog-price-error">{labels.priceError}</p>}
        <div className={styles.footer}><button type="button" onClick={() => {setSelected([]);setMin("");setMax("");setError(false);navigate({...query,filters:{category:query.filters.category}});setModal(false);}}>{labels.reset}</button><button type="button" onClick={apply} data-testid="catalog-filter-apply">{labels.apply}</button></div>
      </div>
    </Popup>
    {pending && <span role="status">{labels.updating}</span>}
  </div>;
}