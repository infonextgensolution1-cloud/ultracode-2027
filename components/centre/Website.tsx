"use client";
import { Page, Panel, Table, useAdmin } from "./shared";

type Count = { page_views: number; whatsapp_clicks: number; call_clicks: number };
type Traffic = Count & { day?: string; source?: string; page_path?: string; device?: string };
type Data = { days: number; totals: Count; daily: Traffic[]; sources: Traffic[]; pages: Traffic[]; devices: Traffic[] };

const countCells = (r: Count): number[] => [r.page_views, r.whatsapp_clicks, r.call_clicks];
const COUNT_HEAD = ["Page views", "WhatsApp clicks", "Call clicks"];

export default function Website() {
  const { data, error, reload } = useAdmin<Data>("website-traffic");
  return (
    <Page
      title="Website traffic"
      intro="Page views and WhatsApp / telephone clicks on the public website, counted by NGMS's own counter. No cookies and no personal details are stored."
      error={error}
      loading={!data && !error}
    >
      <button type="button" onClick={reload}>Refresh</button>
      {data && (
        <>
          <Panel title={`Last ${data.days} days`}>
            <Table head={COUNT_HEAD} rows={[countCells(data.totals)]} />
          </Panel>
          <Panel title="Daily">
            <Table head={["Day", ...COUNT_HEAD]} rows={data.daily.map(r => [r.day ?? "", ...countCells(r)])} empty="No visits recorded yet." />
          </Panel>
          <Panel title="By campaign source">
            <Table head={["Source", ...COUNT_HEAD]} rows={data.sources.map(r => [r.source ?? "", ...countCells(r)])} empty="No visits recorded yet." />
          </Panel>
          <Panel title="By page">
            <Table head={["Page", ...COUNT_HEAD]} rows={data.pages.map(r => [r.page_path ?? "", ...countCells(r)])} empty="No visits recorded yet." />
          </Panel>
          <Panel title="By device">
            <Table head={["Device", ...COUNT_HEAD]} rows={data.devices.map(r => [r.device ?? "", ...countCells(r)])} empty="No visits recorded yet." />
          </Panel>
        </>
      )}
    </Page>
  );
}
