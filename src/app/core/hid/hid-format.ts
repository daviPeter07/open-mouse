import { CollectionInfo } from './hid.models';

export function toCollectionInfo(c: HIDCollectionInfo): CollectionInfo {
  const ids = (reports: HIDReportInfo[] | undefined) => (reports ?? []).map((r) => r.reportId ?? 0);
  return {
    usagePage: c.usagePage ?? 0,
    usage: c.usage ?? 0,
    inputReports: ids(c.inputReports),
    outputReports: ids(c.outputReports),
    featureReports: ids(c.featureReports),
  };
}
