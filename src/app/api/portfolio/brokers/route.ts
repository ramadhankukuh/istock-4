import {
  deleteBroker,
  getBrokers,
  patchBroker,
  postBroker,
} from "@/modules/portfolio/services/broker.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = getBrokers;
export const POST = postBroker;
export const PATCH = patchBroker;
export const DELETE = deleteBroker;
