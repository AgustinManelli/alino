"use client";

import { AnimatePresence, motion } from "motion/react";
import { SortableFolder } from "../../Folders/sortable-folder";
import { ListCard } from "../../ListCard";
import type { ListsType, FolderType } from "@/lib/schemas/app.types";
import type { NormalizedItem } from "../utils/types";
import { variants } from "../animations/variants";

export function RootItems({
  items,
  isDraggingAny,
  animations,
}: {
  items: NormalizedItem[];
  isDraggingAny: boolean;
  animations: boolean;
}) {
  return (
    <AnimatePresence>
      {items.map((item, index) => {
        if (item.kind === "folder") {
          const folder = item.data as FolderType;
          return (
            <motion.div
              custom={index < 10 ? index : 0}
              layout={isDraggingAny ? false : items.length < 15 ? "position" : false}
              variants={animations ? variants : undefined}
              initial="initial"
              animate="visible"
              exit="exit"
              key={`folder-${item.id}`}
              id={item.id}
            >
              <SortableFolder
                folder={folder}
                lists={item.childrens}
                isDragging={isDraggingAny}
              />
            </motion.div>
          );
        }
        const list = item.data as ListsType;
        return (
          <motion.div
            custom={index < 10 ? index : 0}
            layout={isDraggingAny ? false : items.length < 15 ? "position" : false}
            variants={animations ? variants : undefined}
            initial="initial"
            animate="visible"
            exit="exit"
            key={`list-${item.id}`}
            id={item.id}
          >
            <ListCard list={list} />
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}
