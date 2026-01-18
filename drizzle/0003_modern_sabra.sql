CREATE TABLE `website_content` (
	`id` int AUTO_INCREMENT NOT NULL,
	`section` varchar(100) NOT NULL,
	`title` text,
	`subtitle` text,
	`description` text,
	`content` text,
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `website_content_id` PRIMARY KEY(`id`),
	CONSTRAINT `website_content_section_unique` UNIQUE(`section`)
);
